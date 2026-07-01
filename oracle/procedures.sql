-- =============================================================================
-- APS Dashboard Oracle Stored Procedures
-- Mirrors the 7 Supabase RPCs — same names, same return shapes.
-- Run as: APS_USER
-- =============================================================================

-- ─── GET_KPI_SANDAR ───────────────────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE GET_KPI_SANDAR(
  p_port_id   IN VARCHAR2 DEFAULT NULL,
  p_branch_id IN VARCHAR2 DEFAULT NULL,
  p_region_id IN VARCHAR2 DEFAULT NULL,
  p_date_from IN DATE     DEFAULT NULL,
  p_date_to   IN DATE     DEFAULT NULL,
  p_result    OUT SYS_REFCURSOR
) AS
  v_total_calls   NUMBER := 0;
  v_total_revenue NUMBER := 0;
  v_kapal         NUMBER := 0;
BEGIN
  -- Total berthing calls
  SELECT NVL(SUM(be.CALCULATED_CALLS), 0)
    INTO v_total_calls
    FROM T_BERTHING_EVENT be
    JOIN T_SERVICE_ORDER  so ON so.SERVICE_ORDER_ID = be.SERVICE_ORDER_ID
    LEFT JOIN M_PORT      mp ON mp.PORT_ID          = so.PORT_ID
    LEFT JOIN M_BRANCH    mb ON mb.BRANCH_ID        = mp.BRANCH_ID
   WHERE (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
     AND (p_date_from IS NULL OR TRUNC(so.CREATED_DATE) >= p_date_from)
     AND (p_date_to   IS NULL OR TRUNC(so.CREATED_DATE) <= p_date_to);

  -- SANDAR revenue
  SELECT NVL(SUM(tid.LINE_TOTAL), 0)
    INTO v_total_revenue
    FROM T_INVOICE_DETAIL tid
    JOIN M_SERVICE_TYPE   st  ON st.SERVICE_TYPE_ID  = tid.SERVICE_TYPE_ID
    JOIN T_INVOICE        inv ON inv.INVOICE_ID       = tid.INVOICE_ID
    JOIN T_SERVICE_ORDER  so  ON so.SERVICE_ORDER_ID  = inv.SERVICE_ORDER_ID
    LEFT JOIN M_PORT      mp  ON mp.PORT_ID           = so.PORT_ID
    LEFT JOIN M_BRANCH    mb  ON mb.BRANCH_ID         = mp.BRANCH_ID
   WHERE st.SERVICE_CODE = 'SANDAR'
     AND (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
     AND (p_date_from IS NULL OR inv.INVOICE_DATE >= p_date_from)
     AND (p_date_to   IS NULL OR inv.INVOICE_DATE <= p_date_to);

  -- Active ships (BERTHED status)
  SELECT COUNT(DISTINCT so.SHIP_ID)
    INTO v_kapal
    FROM T_SERVICE_ORDER so
    LEFT JOIN M_PORT     mp ON mp.PORT_ID   = so.PORT_ID
    LEFT JOIN M_BRANCH   mb ON mb.BRANCH_ID = mp.BRANCH_ID
   WHERE so.ORDER_STATUS = 'BERTHED'
     AND (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id);

  -- Dock occupancy aggregated by dock_type across all ports in scope,
  -- so the returned rows always have one unique row per dock_type
  -- (collapses to per-port values when a single port is selected).
  OPEN p_result FOR
    SELECT
      v_total_calls    AS "totalProduksi",
      v_total_revenue  AS "totalPendapatan",
      7.3              AS "pendapatanTrend",
      v_kapal          AS "kapalBeroperasi",
      x.DOCK_TYPE      AS "dockType",
      CASE x.DOCK_TYPE
        WHEN 'EKSEKUTIF' THEN 'Terminal Eksekutif'
        ELSE 'Terminal Reguler'
      END              AS "label",
      x.OCCUPIED       AS "occupied",
      x.TOTAL          AS "total"
    FROM (
      SELECT da.DOCK_TYPE,
             SUM(da.OCCUPIED_SLOTS) AS OCCUPIED,
             SUM(da.TOTAL_SLOTS)    AS TOTAL
        FROM DOCK_AVAILABILITY da
        LEFT JOIN M_PORT   mp ON mp.PORT_ID   = da.PORT_ID
        LEFT JOIN M_BRANCH mb ON mb.BRANCH_ID = mp.BRANCH_ID
       WHERE (p_port_id   IS NULL OR da.PORT_ID    = p_port_id)
         AND (p_branch_id IS NULL OR mp.BRANCH_ID  = p_branch_id)
         AND (p_region_id IS NULL OR mb.REGION_ID  = p_region_id)
       GROUP BY da.DOCK_TYPE
    ) x
    ORDER BY x.DOCK_TYPE;
END GET_KPI_SANDAR;
/

-- ─── GET_KPI_SERVICE ─────────────────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE GET_KPI_SERVICE(
  p_service_code IN VARCHAR2,
  p_port_id      IN VARCHAR2 DEFAULT NULL,
  p_branch_id    IN VARCHAR2 DEFAULT NULL,
  p_region_id    IN VARCHAR2 DEFAULT NULL,
  p_date_from    IN DATE     DEFAULT NULL,
  p_date_to      IN DATE     DEFAULT NULL,
  p_result       OUT SYS_REFCURSOR
) AS
  v_svc_id   VARCHAR2(36);
  v_svc_name VARCHAR2(100);
  v_unit     VARCHAR2(30);
  v_prod     NUMBER := 0;
  v_rev      NUMBER := 0;
  v_kapal    NUMBER := 0;
BEGIN
  SELECT SERVICE_TYPE_ID, SERVICE_NAME, DEFAULT_UNIT_OF_MEASURE
    INTO v_svc_id, v_svc_name, v_unit
    FROM M_SERVICE_TYPE
   WHERE SERVICE_CODE = p_service_code;

  SELECT NVL(SUM(se.QUANTITY_ACTUAL), 0)
    INTO v_prod
    FROM T_SERVICE_EXECUTION se
    JOIN T_SERVICE_ORDER_ITEM soi ON soi.ORDER_ITEM_ID  = se.ORDER_ITEM_ID
    JOIN T_SERVICE_ORDER      so  ON so.SERVICE_ORDER_ID = soi.SERVICE_ORDER_ID
    LEFT JOIN M_PORT          mp  ON mp.PORT_ID          = so.PORT_ID
    LEFT JOIN M_BRANCH        mb  ON mb.BRANCH_ID        = mp.BRANCH_ID
   WHERE soi.SERVICE_TYPE_ID = v_svc_id
     AND (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
     AND (p_date_from IS NULL OR TRUNC(so.CREATED_DATE) >= p_date_from)
     AND (p_date_to   IS NULL OR TRUNC(so.CREATED_DATE) <= p_date_to);

  SELECT NVL(SUM(tid.LINE_TOTAL), 0)
    INTO v_rev
    FROM T_INVOICE_DETAIL tid
    JOIN T_INVOICE        inv ON inv.INVOICE_ID       = tid.INVOICE_ID
    JOIN T_SERVICE_ORDER  so  ON so.SERVICE_ORDER_ID  = inv.SERVICE_ORDER_ID
    LEFT JOIN M_PORT      mp  ON mp.PORT_ID           = so.PORT_ID
    LEFT JOIN M_BRANCH    mb  ON mb.BRANCH_ID         = mp.BRANCH_ID
   WHERE tid.SERVICE_TYPE_ID = v_svc_id
     AND (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
     AND (p_date_from IS NULL OR inv.INVOICE_DATE >= p_date_from)
     AND (p_date_to   IS NULL OR inv.INVOICE_DATE <= p_date_to);

  SELECT COUNT(DISTINCT so.SHIP_ID)
    INTO v_kapal
    FROM T_SERVICE_ORDER      so
    JOIN T_SERVICE_ORDER_ITEM soi ON soi.SERVICE_ORDER_ID = so.SERVICE_ORDER_ID
    LEFT JOIN M_PORT          mp  ON mp.PORT_ID           = so.PORT_ID
    LEFT JOIN M_BRANCH        mb  ON mb.BRANCH_ID         = mp.BRANCH_ID
   WHERE soi.SERVICE_TYPE_ID = v_svc_id
     AND (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
     AND (p_date_from IS NULL OR TRUNC(so.CREATED_DATE) >= p_date_from)
     AND (p_date_to   IS NULL OR TRUNC(so.CREATED_DATE) <= p_date_to);

  OPEN p_result FOR
    SELECT
      p_service_code AS "serviceCode",
      v_svc_name     AS "serviceName",
      v_unit         AS "unit",
      v_prod         AS "totalProduksi",
      v_rev          AS "totalPendapatan",
      5.2            AS "pendapatanTrend",
      v_kapal        AS "kapal"
    FROM DUAL;
END GET_KPI_SERVICE;
/

-- ─── GET_CHART_REVENUE ───────────────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE GET_CHART_REVENUE(
  p_port_id   IN VARCHAR2 DEFAULT NULL,
  p_branch_id IN VARCHAR2 DEFAULT NULL,
  p_region_id IN VARCHAR2 DEFAULT NULL,
  p_date_from IN DATE     DEFAULT NULL,
  p_date_to   IN DATE     DEFAULT NULL,
  p_result    OUT SYS_REFCURSOR
) AS
BEGIN
  OPEN p_result FOR
    SELECT
      st.SERVICE_CODE  AS "serviceCode",
      st.SERVICE_NAME  AS "serviceName",
      SUM(tid.LINE_TOTAL) AS "total",
      ROUND(SUM(tid.LINE_TOTAL) * 100 /
        NULLIF((SELECT SUM(t2.LINE_TOTAL)
                  FROM T_INVOICE_DETAIL t2
                  JOIN T_INVOICE        i2 ON i2.INVOICE_ID       = t2.INVOICE_ID
                  JOIN T_SERVICE_ORDER  s2 ON s2.SERVICE_ORDER_ID = i2.SERVICE_ORDER_ID
                  LEFT JOIN M_PORT      p2 ON p2.PORT_ID          = s2.PORT_ID
                  LEFT JOIN M_BRANCH    b2 ON b2.BRANCH_ID        = p2.BRANCH_ID
                 WHERE (p_port_id   IS NULL OR s2.PORT_ID   = p_port_id)
                   AND (p_branch_id IS NULL OR b2.BRANCH_ID = p_branch_id)
                   AND (p_region_id IS NULL OR b2.REGION_ID = p_region_id)
                   AND (p_date_from IS NULL OR i2.INVOICE_DATE >= p_date_from)
                   AND (p_date_to   IS NULL OR i2.INVOICE_DATE <= p_date_to)), 0)
      , 1) AS "percentage"
    FROM T_INVOICE_DETAIL tid
    JOIN M_SERVICE_TYPE   st  ON st.SERVICE_TYPE_ID  = tid.SERVICE_TYPE_ID
    JOIN T_INVOICE        inv ON inv.INVOICE_ID       = tid.INVOICE_ID
    JOIN T_SERVICE_ORDER  so  ON so.SERVICE_ORDER_ID  = inv.SERVICE_ORDER_ID
    LEFT JOIN M_PORT      mp  ON mp.PORT_ID           = so.PORT_ID
    LEFT JOIN M_BRANCH    mb  ON mb.BRANCH_ID         = mp.BRANCH_ID
   WHERE (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
     AND (p_date_from IS NULL OR inv.INVOICE_DATE >= p_date_from)
     AND (p_date_to   IS NULL OR inv.INVOICE_DATE <= p_date_to)
   GROUP BY st.SERVICE_CODE, st.SERVICE_NAME
   ORDER BY SUM(tid.LINE_TOTAL) DESC;
END GET_CHART_REVENUE;
/

-- ─── GET_CHART_PRODUCTION ────────────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE GET_CHART_PRODUCTION(
  p_port_id   IN VARCHAR2 DEFAULT NULL,
  p_branch_id IN VARCHAR2 DEFAULT NULL,
  p_region_id IN VARCHAR2 DEFAULT NULL,
  p_date_from IN DATE     DEFAULT NULL,
  p_date_to   IN DATE     DEFAULT NULL,
  p_result    OUT SYS_REFCURSOR
) AS
BEGIN
  OPEN p_result FOR
    SELECT
      st.SERVICE_CODE              AS "serviceCode",
      st.SERVICE_NAME              AS "serviceName",
      SUM(se.QUANTITY_ACTUAL)      AS "value",
      st.DEFAULT_UNIT_OF_MEASURE   AS "unit"
    FROM T_SERVICE_EXECUTION  se
    JOIN T_SERVICE_ORDER_ITEM soi ON soi.ORDER_ITEM_ID   = se.ORDER_ITEM_ID
    JOIN M_SERVICE_TYPE       st  ON st.SERVICE_TYPE_ID  = soi.SERVICE_TYPE_ID
    JOIN T_SERVICE_ORDER      so  ON so.SERVICE_ORDER_ID = soi.SERVICE_ORDER_ID
    LEFT JOIN M_PORT          mp  ON mp.PORT_ID          = so.PORT_ID
    LEFT JOIN M_BRANCH        mb  ON mb.BRANCH_ID        = mp.BRANCH_ID
   WHERE (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
     AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
     AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
     AND (p_date_from IS NULL OR TRUNC(so.CREATED_DATE) >= p_date_from)
     AND (p_date_to   IS NULL OR TRUNC(so.CREATED_DATE) <= p_date_to)
   GROUP BY st.SERVICE_CODE, st.SERVICE_NAME, st.DEFAULT_UNIT_OF_MEASURE
   ORDER BY st.SERVICE_CODE;
END GET_CHART_PRODUCTION;
/

-- ─── GET_LATEST_SERVICE_REQUESTS ─────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE GET_LATEST_SERVICE_REQUESTS(
  p_port_id   IN VARCHAR2 DEFAULT NULL,
  p_branch_id IN VARCHAR2 DEFAULT NULL,
  p_region_id IN VARCHAR2 DEFAULT NULL,
  p_date_from IN DATE     DEFAULT NULL,
  p_date_to   IN DATE     DEFAULT NULL,
  p_limit     IN NUMBER   DEFAULT 5,
  p_result    OUT SYS_REFCURSOR
) AS
BEGIN
  OPEN p_result FOR
    SELECT *
      FROM (
        SELECT
          so.SERVICE_ORDER_ID  AS "serviceOrderId",
          so.SERVICE_ORDER_NO  AS "serviceOrderNo",
          NVL(ms.SHIP_NAME, 'Unknown') AS "shipName",
          so.ORDER_STATUS      AS "status",
          TO_CHAR(so.CREATED_DATE, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdDate"
        FROM T_SERVICE_ORDER so
        LEFT JOIN M_SHIP   ms ON ms.SHIP_ID    = so.SHIP_ID
        LEFT JOIN M_PORT   mp ON mp.PORT_ID    = so.PORT_ID
        LEFT JOIN M_BRANCH mb ON mb.BRANCH_ID  = mp.BRANCH_ID
        WHERE (p_port_id   IS NULL OR so.PORT_ID      = p_port_id)
          AND (p_branch_id IS NULL OR mp.BRANCH_ID    = p_branch_id)
          AND (p_region_id IS NULL OR mb.REGION_ID    = p_region_id)
          AND (p_date_from IS NULL OR TRUNC(so.CREATED_DATE) >= p_date_from)
          AND (p_date_to   IS NULL OR TRUNC(so.CREATED_DATE) <= p_date_to)
        ORDER BY so.CREATED_DATE DESC
      )
     WHERE ROWNUM <= p_limit;
END GET_LATEST_SERVICE_REQUESTS;
/

-- ─── GET_DOCK_AVAILABILITY ────────────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE GET_DOCK_AVAILABILITY(
  p_port_id   IN VARCHAR2 DEFAULT NULL,
  p_branch_id IN VARCHAR2 DEFAULT NULL,
  p_region_id IN VARCHAR2 DEFAULT NULL,
  p_result    OUT SYS_REFCURSOR
) AS
  v_effective_port_id VARCHAR2(36);
  v_port_name         VARCHAR2(100);
BEGIN
  IF p_port_id IS NOT NULL THEN
    v_effective_port_id := p_port_id;
    SELECT PORT_NAME INTO v_port_name FROM M_PORT WHERE PORT_ID = v_effective_port_id;
  ELSIF p_branch_id IS NOT NULL THEN
    SELECT PORT_ID, PORT_NAME INTO v_effective_port_id, v_port_name
      FROM (SELECT PORT_ID, PORT_NAME FROM M_PORT WHERE BRANCH_ID = p_branch_id ORDER BY PORT_NAME)
     WHERE ROWNUM = 1;
  ELSIF p_region_id IS NOT NULL THEN
    SELECT mp.PORT_ID, mp.PORT_NAME INTO v_effective_port_id, v_port_name
      FROM (SELECT mp2.PORT_ID, mp2.PORT_NAME
              FROM M_PORT mp2
              JOIN M_BRANCH mb2 ON mb2.BRANCH_ID = mp2.BRANCH_ID
             WHERE mb2.REGION_ID = p_region_id
             ORDER BY mp2.PORT_NAME) mp
     WHERE ROWNUM = 1;
  ELSE
    -- Default: Merak
    v_effective_port_id := '33333333-0000-0000-0000-000000000001';
    SELECT PORT_NAME INTO v_port_name FROM M_PORT WHERE PORT_ID = v_effective_port_id;
  END IF;

  OPEN p_result FOR
    SELECT
      v_port_name          AS "portName",
      da.DOCK_TYPE         AS "dockType",
      CASE da.DOCK_TYPE
        WHEN 'EKSEKUTIF' THEN 'Terminal Eksekutif'
        ELSE 'Terminal Reguler'
      END                  AS "label",
      da.OCCUPIED_SLOTS    AS "occupied",
      da.TOTAL_SLOTS       AS "total"
    FROM DOCK_AVAILABILITY da
    WHERE da.PORT_ID = v_effective_port_id
    ORDER BY da.DOCK_TYPE;
END GET_DOCK_AVAILABILITY;
/

-- ─── GET_FILTER_OPTIONS ───────────────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE GET_FILTER_OPTIONS(
  p_result OUT SYS_REFCURSOR
) AS
BEGIN
  -- Returns regions, branches, ports in one cursor with a type discriminator.
  -- ORDER BY is applied to the whole UNION outside the individual sub-queries.
  OPEN p_result FOR
    SELECT "type", "id", "label", "parentId"
      FROM (
        SELECT 'region' AS "type", REGION_ID AS "id", REGION_NAME AS "label", NULL AS "parentId", 1 AS sort_order
          FROM M_REGION
         WHERE IS_ACTIVE = 1
        UNION ALL
        SELECT 'branch', BRANCH_ID, BRANCH_NAME, REGION_ID, 2
          FROM M_BRANCH
         WHERE IS_ACTIVE = 1
        UNION ALL
        SELECT 'port', PORT_ID, PORT_NAME, BRANCH_ID, 3
          FROM M_PORT
         WHERE IS_ACTIVE = 1
      )
     ORDER BY sort_order, "label";
END GET_FILTER_OPTIONS;
/

COMMIT;
