# Guest (Unauthenticated) User Guide

This guide covers what **unauthenticated visitors** can access in Finnley before signing in.

---

## Landing & Authentication (`/`)

- Visiting `/` or `/map` without an active session displays the **Login** page (`LoginPage`).
- The bottom navigation bar is hidden until you sign in.
- From this screen, you can:
  1. **Sign In** with an existing Customer or Business account.
  2. **Create an Account** (`Sign up`), choosing either **Customer** or **Business** as your account type.
  3. **Request a Password Reset** (`Forgot password?`) by entering your registered email address.

---

## Password Reset (`/reset` or `/reset-password`)

If you requested a password reset, open the reset link containing `?reset_tok=<token>` (or `?token=<token>`):

1. Enter a new password (minimum 6 characters) and confirm it.
2. Submit the form to update your password.
3. Click **Back to Sign in** to log in with your new credentials.

> **Note:** Reset tokens expire after **1 hour**. If a token is missing or expired, return to `/` and request a new reset link.

---

## Protected Routes

- Attempting to visit `/vendor/my-business` while signed out automatically redirects back to `/`.
- Saving favorites, managing a profile, scheduling business hours, and viewing personalized account recommendations require signing in.
