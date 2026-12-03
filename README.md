# Cake N More

A complete, responsive plain HTML/CSS/JavaScript website for a homemade cake business, hosted with GitHub Pages and backed by Firebase.

## 1. Create the Firebase project

1. Open **https://console.firebase.google.com** and select **Add project**.
2. Enter a project name and complete the setup.
3. Open **Project settings → General** and add a **Web app**.
4. Copy the `firebaseConfig` values shown in Firebase.
5. Paste them into the clearly marked `firebaseConfig` placeholder at the top of `app.js`.

## 2. Enable Authentication

1. In Firebase Console, open **Authentication → Get started**.
2. Choose **Email/Password** and enable it.
3. Open **Users → Add user**.
4. Create the owner's real email and password. No password is stored in the website code.

## 3. Create Firestore

1. Open **Firestore Database → Create database**.
2. Start in production mode.
3. Open the **Rules** tab and replace the rules with the `firestore.rules` file from this repository.
4. Publish the rules.

The sample cakes are added automatically when the public catalogue first loads.

## 4. Enable Firebase Storage

1. Open **Storage → Get started**.
2. Create the storage bucket.
3. Open **Rules** and add authenticated-owner write access. For example:

```text
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /cakes/{fileName} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

For stronger security, restrict writes to your owner Firebase UID by also checking `request.auth.uid == "YOUR_OWNER_UID"`.

## 5. Authorize the GitHub Pages domain

1. Open **Authentication → Settings → Authorized domains**.
2. Add `<your-github-username>.github.io`.

## 6. Host on GitHub Pages

1. Open the repository on GitHub.
2. Choose **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`.
5. Save and wait for the Pages URL to appear.

The site uses only `index.html`, `style.css`, `app.js`, and `README.md`, so no build step is required.

## 7. Customize contact details

Update the WhatsApp number and Instagram link near `setupSocialLinks()` in `app.js`.

## Security note

Firestore rules control real access. Hide/edit UI elements are not security. Only an authenticated owner should be able to change cakes and read orders.
