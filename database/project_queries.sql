
-- =====================================================
-- EWU CAMPUS MAINTENANCE SYSTEM
-- CSE302 Database Systems Project
-- SQL Queries
-- =====================================================

USE ewu_campus_maintenance;


-- =====================================================
-- QUERY 1: JOIN
-- Display complaints with user, category and status
-- =====================================================

SELECT
    c.complaint_id,
    c.title,
    u.name AS submitted_by,
    cat.category_name,
    s.status_name
FROM complaints c
JOIN users u
    ON c.user_id = u.user_id
JOIN categories cat
    ON c.category_id = cat.category_id
JOIN statuses s
    ON c.status_id = s.status_id;


-- =====================================================
-- QUERY 2: AGGREGATION
-- Count complaints under each status
-- =====================================================

SELECT
    s.status_name,
    COUNT(c.complaint_id) AS total_complaints
FROM statuses s
LEFT JOIN complaints c
    ON s.status_id = c.status_id
GROUP BY
    s.status_id,
    s.status_name
ORDER BY s.status_id;


-- =====================================================
-- QUERY 3: SUBQUERY
-- Find complaints belonging to a selected category
-- =====================================================

SELECT
    complaint_id,
    title
FROM complaints
WHERE category_id IN (
    SELECT category_id
    FROM categories
    WHERE category_name = 'Projector'
);


-- =====================================================
-- QUERY 4: CTE (Common Table Expression)
-- Count complaints for each category
-- =====================================================

WITH ComplaintSummary AS (
    SELECT
        category_id,
        COUNT(*) AS total
    FROM complaints
    GROUP BY category_id
)
SELECT
    cat.category_name,
    cs.total AS total_complaints
FROM ComplaintSummary cs
JOIN categories cat
    ON cs.category_id = cat.category_id;


-- =====================================================
-- QUERY 5: WINDOW FUNCTION
-- Rank complaints by creation date
-- =====================================================

SELECT
    complaint_id,
    title,
    created_at,
    ROW_NUMBER() OVER (
        ORDER BY created_at DESC
    ) AS complaint_rank
FROM complaints;


-- =====================================================
-- QUERY 6: MULTIPLE JOINS
-- Display complaint location and assigned staff
-- =====================================================

SELECT
    c.complaint_id,
    c.title,
    l.building_name,
    l.room_number,
    s.status_name,
    sa.assigned_at,
    u.name AS assigned_staff
FROM complaints c
JOIN locations l
    ON c.location_id = l.location_id
JOIN statuses s
    ON c.status_id = s.status_id
LEFT JOIN staff_assignments sa
    ON c.complaint_id = sa.complaint_id
LEFT JOIN users u
    ON sa.staff_id = u.user_id;


-- =====================================================
-- END OF SQL QUERIES
-- =====================================================
