# Customer User Guide

This guide explains how **Customer** accounts (`type: "customer"`) use Finnley to discover local mobile vendors, save favorites, and get personalized recommendations.

---

## Navigation Overview

Once signed in as a Customer, the bottom navigation bar provides three main tabs:

| Tab | Route | Purpose |
| --- | --- | --- |
| **Explore** | `/` or `/map` | Interactive map and searchable list of nearby vendors |
| **For you** | `/recommended` | Personalized vendor recommendations ranked by your liked categories and distance |
| **Account** | `/profile` | Manage your home city, saved favorites, account details, and sign out |

---

## 1. Creating an Account & Signing In

1. Open the app at `/` (the **Login** screen).
2. **To Sign Up:**
   - Select **Sign up**.
   - Keep the account type set to **Customer**.
   - Enter your name (optional), email address, and a password (minimum 6 characters), then confirm your password.
   - Submit the form to create your account and automatically sign in.
3. **To Sign In:**
   - Enter your email and password and submit.
4. **Forgot Password:**
   - Click **Forgot password?** on the sign-in screen and enter your email address.
   - Open the password reset link (`/reset?reset_tok=...` or `/reset-password?reset_tok=...`), enter a new password (minimum 6 characters), and confirm it.

---

## 2. Exploring Vendors on the Map (`Explore`)

The **Explore** tab (`/map` or `/`) displays an interactive Google Map with clustered vendor pins and a synchronized vendor list.

- **Centering the Map:** If you have set a home city in your **Account** profile, the map automatically centers on your city and calculates distances in miles to each vendor.
- **Searching Vendors:** Use the search bar at the top of the map to filter vendors by:
  - Vendor name (e.g., *"Taco"*, *"Coffee"*)
  - Category / type (e.g., *"Food Truck"*, *"Farmer's Market"*, *"Jewelry"*)
  - City or keywords
- **Pan & Zoom Filtering:** Moving or zooming the map updates the visible bounds so you can see vendors currently in view.
- **Selecting a Vendor:** Tap a pin on the map or a card in the list to view summary details, distance, and operating hours. Tap through to open the full **Vendor Details** page (`/vendor/:vendorId`).
- **Quick Favoriting:** Tap the **heart** icon on any vendor card to add or remove it from your favorites.

---

## 3. Viewing Vendor Details (`/vendor/:vendorId`)

Selecting a vendor opens its dedicated details page, where you can view:

- **Banner & Logo** (if configured by the vendor)
- **Category & Specialty Tags** (e.g., *Coffee & Cafe*, *Mexican & Latin Food*, *Handcrafted & Artisan Goods*)
- **Location & Operating Hours** (address, city, and current scheduled hours)
- **Contact Information** (email, phone, website, if provided)
- **Favorite Toggle:** Tap the **heart** button in the header to save or unsave the vendor.

---

## 4. Personalized Recommendations (`For you`)

The **For you** tab (`/recommended`) displays up to **6** recommended vendors tailored to your preferences:

1. **How Recommendations Work:**
   - Finnley analyzes your **favorited vendors** to identify your preferred keyword categories (such as *Coffee & Cafe*, *Bakery & Sweets*, *Farm & Produce*, *Jewelry & Accessories*, etc.).
   - If you have set a **home city** in your profile, vendors are also ranked by proximity (in miles) to your location.
2. **Tip:** If you haven't favorited any vendors yet, tap the **heart** icon on a few vendors you like on the map to unlock category-ranked recommendations.

---

## 5. Managing Your Account (`Account`)

Open the **Account** tab (`/profile`) to manage your profile and preferences:

### Setting Your Home City
1. In the **Location** section, type your city or address and save.
2. Finnley geocodes your city and saves the coordinates to your profile.
3. The **Explore** map and **For you** recommendations immediately update to center on your city and show distances in miles.
4. You can also **Clear** your saved location at any time to revert to the default map center.

### Managing Favorites
- View all of your saved vendors directly in your profile, check your total **Favorites** count, open a vendor's details page, or remove items from your list.

### Updating Account Details
- To update your **name** or **email**, enter your **current password** to confirm the change before saving.

### Signing Out
- Use the **Sign out** button on the Account page to clear your session and return to the login screen.
