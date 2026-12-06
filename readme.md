# 🛒 CampusMart — Apna Hostel Mart of IIIT Ranchi

**CampusMart** is a peer-to-peer campus buy-and-sell marketplace built for **IIIT Ranchi** students. It makes buying and selling hostel and academic essentials fast, safe, and effortless with college roll-number verification, direct image uploads, and real-time offer negotiation.

🌐 **Live App:** [https://campus-mart-client-tau.vercel.app](https://campus-mart-client-tau.vercel.app)  
📦 **Repository:** [https://github.com/Sujoy-mondal14/Campus-Mart](https://github.com/Sujoy-mondal14/Campus-Mart)

---

## ✨ Features

- **Student-Verified Authentication:** Sign up with Email/Password, Phone OTP (via Appwrite), and college roll number (e.g., `2025UG1007`) synced with MongoDB.
- **Direct Signed Image Uploads:** Listings upload photos directly to Cloudinary using backend-generated signed parameters scoped per user (`campus-mart/<appwriteUserId>/`), with desktop webcam capture support.
- **Automatic Media Cleanup:** Removing a photo or deleting an unsold listing automatically cleans up the corresponding asset from Cloudinary.
- **Real-Time Negotiation Chat:** Powered by Firebase Cloud Firestore with custom auth tokens minted by the backend.
- **Atomic Orders & Ratings:** Buyers can submit offers directly in chat; when a seller accepts, the listing atomically flips to `sold`, an `Order` document is created in MongoDB, and both buyer and seller can leave 1–5 star ratings.
- **Support / Donate Page:** Built-in UPI donation support for campus contributors.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, React Router, Axios |
| **Backend** | Node.js 20+, Serverless Framework v4, AWS Lambda, HTTP API Gateway |
| **Database** | MongoDB Atlas (Users, Listings, Orders, Ratings) |
| **Authentication** | Appwrite (Email/Password + Phone OTP) & Firebase Admin (Custom Tokens) |
| **Real-Time Chat** | Firebase Cloud Firestore (with custom `firestore.rules`) |
| **Media Storage** | Cloudinary (Signed direct uploads) |
| **Hosting** | Vercel (Frontend) + AWS Lambda `ap-south-1` (Backend) |

---

## 📁 Project Structure

```text
Campus-Mart/
├── client/                  # React + Vite frontend
│   ├── public/assets/       # college-logo.png, dev-donate-qr.png
│   └── src/                 # Pages, components, API client (axios.js)
├── server/                  # AWS Lambda + Serverless Framework v4 backend
│   ├── controllers/         # Upload signatures, auth, listings, orders
│   └── serverless.yml       # Serverless deployment config
└── firestore.rules          # Cloud Firestore security rules
```

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js 20+** and **npm**
- Accounts for: **MongoDB Atlas**, **Appwrite**, **Cloudinary**, **Firebase**, and **AWS** (for deployment)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Sujoy-mondal14/Campus-Mart.git
cd Campus-Mart

npm install --prefix server
npm install --prefix client
```

*(Optional)* Replace placeholder branding in `client/public/assets/` while keeping the exact filenames:
- `client/public/assets/college-logo.png`
- `client/public/assets/dev-donate-qr.png`

### 2. Configure Environment Variables

Copy the example files and fill in your credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env`**
```env
AWS_REGION=ap-south-1
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_uri
APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=your_appwrite_project_id
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

**`client/.env`**
```env
VITE_API_BASE_URL=http://localhost:3000
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=your_appwrite_project_id
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_DEV_UPI_ID=your_upi_id@bank
```

### 3. Deploy Firestore Security Rules

From the project root:

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use <YOUR_FIREBASE_PROJECT_ID>
npx -y firebase-tools@latest deploy --only firestore:rules
```

### 4. Run Locally

Start the backend and frontend in two separate terminals:

```bash
# Terminal 1: Local Lambda + HTTP API emulator (port 3000)
cd server
npx serverless offline
```

```bash
# Terminal 2: Vite dev server (port 5173)
cd client
npm run dev
```

Visit `http://localhost:5173` to use the app locally.

---

## ☁️ Deployment

### Backend (AWS Lambda via Serverless v4)

```bash
cd server
npx serverless login
NODE_ENV=production npx serverless deploy --stage prod
```

Verify the deployed API:
```bash
curl https://<your-api-id>.execute-api.ap-south-1.amazonaws.com/health
# Expected: {"ok":true}
```

### Frontend (Vercel / Netlify / Cloudflare Pages)
1. Set **Root Directory** to `client`, **Build Command** to `npm run build`, and **Output Directory** to `dist`.
2. Add all `VITE_*` environment variables, setting `VITE_API_BASE_URL` to your AWS HTTP API URL (without `/api` or a trailing slash).
3. Configure SPA rewrites (`/*` → `/index.html` with status `200`).
4. Add your live frontend domain to **Appwrite Console → Apps → Web Platform** and update `CLIENT_URL` in `server/.env`, then redeploy the backend.

---

## 🤝 Contributing

Contributions from IIIT Ranchi students and the open-source community are always welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m "Add amazing feature"`)
4. Push to your branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Found a bug or have a feature request? Open an [Issue](https://github.com/Sujoy-mondal14/Campus-Mart/issues) on GitHub!

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).