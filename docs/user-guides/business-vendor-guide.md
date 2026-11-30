# Business / Vendor User Guide

This guide explains how **Business / Vendor** accounts (`type: "business"` or `"vendor"`) use Finnley to manage their mobile business profile, schedule live operating locations and hours, customize branding, and appear on the customer map.

---

## Navigation Overview

Once signed in as a Business user, the bottom navigation bar provides three main tabs:

| Tab | Route | Purpose |
| --- | --- | --- |
| **Explore** | `/` or `/map` | View your live/scheduled pin and browse other vendors on the map |
| **Business** | `/vendor/my-business` (also `/business`) | Preview your public business details page as customers see it |
| **Account** | `/profile` | Schedule live location & hours, upload branding, set keywords, and manage account details |

> **Note:** Business accounts do not have a `/recommended` ("For you") tab; navigating to `/recommended` automatically redirects to `/vendor/my-business`.

---

## 1. Creating a Business Account & Signing In

1. Open the app at `/` (the **Login** screen).
2. **To Sign Up as a Business:**
   - Select **Sign up**.
   - Choose **Business** as the account type.
   - Enter your business name, email address, and a password (minimum 6 characters), then confirm your password.
   - Submitting the form creates both your `User` account (`type: "business"`) and a linked `Vendor` record, and signs you in automatically.
3. **To Sign In:**
   - Enter your email and password and submit.
4. **Forgot Password:**
   - Click **Forgot password?** on the sign-in screen, enter your email, and follow the reset link (`/reset?reset_tok=...` or `/reset-password?reset_tok=...`) to choose a new password.

---

## 2. Scheduling Live Location & Operating Hours (`Account`)

Because mobile vendors move from place to place, Finnley lets you schedule where you will be and for how long from the **Account** (`/profile`) page:

1. **Enter Address / Location:**
   - Type your street address or city in the Business Location form (powered by Google Places autocomplete and geocoding).
2. **Set Operating Window:**
   - Choose your **start date/time** and **finish date/time** (`expiresAt`).
   - Note: If the finish time has already passed, Finnley will prompt you and reset the location instead of publishing an expired pin.
3. **Save & Publish:**
   - Saving geocodes your address, stores your `Location` in the database, and centers the **Explore** map on your scheduled spot.
4. **Automatic Expiration:**
   - When your scheduled finish time (`expiresAt`) is reached, Finnley automatically clears your active location and removes your pin from the live map.
5. **Manual Reset:**
   - Click **Reset / Clear Location** at any time to immediately remove your pin from the map and clear your scheduled hours.

---

## 3. Customizing Branding & Discovery Keywords (`Account`)

On the **Account** (`/profile`) page, you can customize how customers find and recognize your business:

- **Logo & Banner Images:**
  - Upload a **Logo** and **Banner** image for your business storefront.
  - Uploaded images are validated and saved to your vendor branding profile, appearing on your **Business** details page.
- **Discovery Keywords / Tags:**
  - Add comma-separated keywords (e.g., `tacos, salsa, mexican, lunch`) describing your offerings.
  - These keywords power customer search on the **Explore** map and category matching in **For you** recommendations.

---

## 4. Previewing Your Public Storefront (`Business`)

Tap the **Business** tab (`/vendor/my-business`) to preview your vendor details page exactly as customers see it:

- Displays your **Banner**, **Logo**, **Business Name**, **Vendor Type / Category**, and **Matched Specialty Categories**.
- Shows your current **Address**, **City**, **Operating Hours**, and **Keywords**.

---

## 5. Updating Core Business Details & Signing Out (`Account`)

- **Editing Business Name, Email, or Vendor Type:**
  - Open the account details editor on `/profile`.
  - Enter your **current password** to verify your identity before saving changes to your business name, email, or vendor type/category.
- **Signing Out:**
  - Use the **Sign out** button on `/profile` to end your session and return to the login screen.
