# How to Get the Error Message from Browser Console

## Step 1: Open Browser DevTools

Press `F12` or `Ctrl+Shift+I` (Windows) or `Cmd+Option+I` (Mac)

## Step 2: Go to Network Tab

Click on the **"Network"** tab in DevTools

## Step 3: Try the Payment

1. Click the "Pay Now" button on your page
2. Watch the Network tab for a request to `/api/pay`

## Step 4: Find the Pay Request

Look for a request named:
- `pay` or
- `route.ts` or
- The URL that shows when you click Pay Now

## Step 5: Click on the Request

Click on the `/api/pay` request in the Network tab

## Step 6: View the Response

1. Click on the **"Response"** tab
2. You'll see the error message there

**OR**

## Alternative: Check Console Tab

1. Go to the **"Console"** tab in DevTools
2. Look for red error messages
3. The error will show something like:
   - `500 Internal Server Error`
   - `Error: amount_due.status column does not exist`
   - `Failed to fetch student information`

## What to Look For

The error message will likely say:
- `column "status" does not exist`
- `amount_due.status column does not exist`
- `Failed to fetch student information`
- Or a SQL error about the status column

## Copy the Exact Error

**Copy the entire error message** and share it so we can provide the exact fix!


