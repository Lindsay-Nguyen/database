# Remove Drop Buttons

## Steps

1. Update `app/page.tsx` to eliminate the catalog “Drop” button and its supporting logic.  
   - In the section rendering course actions (`handleDropCourse` and JSX around `filteredCourses.map`), remove the drop handler, state usage, and button, leaving only the enroll or status indicators.

2. Update `app/account/page.tsx` to remove the “Drop” control from the enrolled courses list.  
   - Delete the `droppingCourseId` state and `handleDropCourse` function.  
   - Replace the enrolled-course action area with a read-only status badge so no drop UI remains.

3. Clean up any now-unused variables or imports introduced by these removals.  
   - Ensure both files compile without unused hooks or state and keep lint output clean.

## Todos

- catalog-ui-cleanup: remove Drop button/handler from catalog cards
- account-ui-cleanup: remove Drop button/handler from enrolled courses list
- post-cleanup: prune unused state/imports after button removal










