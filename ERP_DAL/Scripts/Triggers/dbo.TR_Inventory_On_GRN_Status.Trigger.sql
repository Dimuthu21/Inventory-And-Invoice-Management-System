USE [ERP_GRN]
GO
/****** Object:  Trigger [dbo].[TR_Inventory_On_GRN_Status]    Script Date: 12/2/2025 5:45:10 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER TRIGGER [dbo].[TR_Inventory_On_GRN_Status]
ON [dbo].[GRN_Header]
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    /*
        We care only about rows where:
        - New.Status = 'Completed'
        - Old.Status <> 'Completed' (or NULL)
        - New.Is_Deleted = 0
    */

    IF OBJECT_ID('tempdb..#WithCode') IS NOT NULL
        DROP TABLE #WithCode;

    ;WITH FinishedGRN AS
    (
        SELECT
            i.GRN_ID,
            i.GRN_No,
            i.Supplier_ID,
            ISNULL(i.Updated_By, i.Created_By) AS Changed_By
        FROM inserted i
        LEFT JOIN deleted d ON i.GRN_ID = d.GRN_ID
        WHERE i.Status = 'Completed'
          AND i.Is_Deleted = 0
          AND (d.Status IS NULL OR d.Status <> 'Completed')
    ),
    QtyByProduct AS
    (
        SELECT
            fg.GRN_ID,
            fg.GRN_No,
            gi.Product_ID,
            gi.Product_Name,
            gi.Unit_Of_Measure,
            SUM(gi.Received_Qty - gi.Damaged_Qty) AS GoodQty,  -- good quantity
            fg.Changed_By
        FROM FinishedGRN fg
        INNER JOIN dbo.GRN_Item gi
            ON gi.GRN_ID = fg.GRN_ID
           AND gi.Is_Deleted = 0
        GROUP BY
            fg.GRN_ID,
            fg.GRN_No,
            gi.Product_ID,
            gi.Product_Name,
            gi.Unit_Of_Measure,
            fg.Changed_By
    ),
    WithCode AS
    (
        -- Try to get Product_Code from Supplier_Item (by Supplier + Product)
        SELECT
            q.GRN_ID,
            q.GRN_No,
            q.Product_ID,
            q.Product_Name,
            q.Unit_Of_Measure,
            q.GoodQty,
            COALESCE(si.Product_Code, '') AS Product_Code,
            q.Changed_By
        FROM QtyByProduct q
        LEFT JOIN dbo.GRN_Header h
            ON h.GRN_ID = q.GRN_ID
        LEFT JOIN dbo.Supplier_Item si
            ON si.Product_ID = q.Product_ID
           AND si.Supplier_ID = h.Supplier_ID
           AND si.Is_Deleted = 0
    )
    -- materialize into temp table so we can reuse it
    SELECT
        GRN_ID,
        GRN_No,
        Product_ID,
        Product_Name,
        Unit_Of_Measure,
        GoodQty,
        Product_Code,
        Changed_By
    INTO #WithCode
    FROM WithCode;

    ----------------------------------------------------------------
    -- 1) Update existing Inventory rows
    ----------------------------------------------------------------
    UPDATE inv
    SET inv.Current_Qty   = inv.Current_Qty + w.GoodQty,
        inv.Product_Name  = w.Product_Name,
        inv.Unit_Of_Measure = w.Unit_Of_Measure,
        inv.Product_Code  = CASE WHEN w.Product_Code <> '' THEN w.Product_Code ELSE inv.Product_Code END,
        inv.Updated_Date  = GETDATE(),
        inv.Updated_By    = w.Changed_By
    FROM dbo.Inventory inv
    INNER JOIN #WithCode w
        ON inv.Product_ID = w.Product_ID
       AND inv.Is_Deleted = 0;

    ----------------------------------------------------------------
    -- 2) Insert new Inventory rows for products not yet in Inventory
    ----------------------------------------------------------------
    INSERT INTO dbo.Inventory
    (
        Product_ID,
        Product_Code,
        Product_Name,
        Unit_Of_Measure,
        Current_Qty,
        Is_Deleted,
        Created_Date,
        Created_By
    )
    SELECT
        w.Product_ID,
        NULLIF(w.Product_Code, ''),
        w.Product_Name,
        w.Unit_Of_Measure,
        w.GoodQty,
        0,
        GETDATE(),
        w.Changed_By
    FROM #WithCode w
    LEFT JOIN dbo.Inventory inv
        ON inv.Product_ID = w.Product_ID
       AND inv.Is_Deleted = 0
    WHERE inv.Product_ID IS NULL;

    ----------------------------------------------------------------
    -- 3) Log every change into Inventory_Log
    ----------------------------------------------------------------
    INSERT INTO dbo.Inventory_Log
    (
        Product_ID,
        Product_Code,
        Product_Name,
        Unit_Of_Measure,
        Qty_Change,
        New_Qty,
        Ref_Type,
        Ref_ID,
        Ref_No,
        Reason,
        Created_Date,
        Created_By
    )
    SELECT
        w.Product_ID,
        NULLIF(w.Product_Code, ''),
        w.Product_Name,
        w.Unit_Of_Measure,
        w.GoodQty,
        inv.Current_Qty,                 -- qty AFTER update/insert
        'GRN_FINISH',
        w.GRN_ID,
        w.GRN_No,
        'Stock increased from GRN finish',
        GETDATE(),
        w.Changed_By
    FROM #WithCode w
    INNER JOIN dbo.Inventory inv
        ON inv.Product_ID = w.Product_ID
       AND inv.Is_Deleted = 0;
END
