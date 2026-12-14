import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCm5ZSkQaAkQ0lxAvGWZhGI5mKT08Z3-n8",
    authDomain: "rentmate-project.firebaseapp.com",
    projectId: "rentmate-project",
    storageBucket: "rentmate-project.firebasestorage.app",
    messagingSenderId: "373448371099",
    appId: "1:373448371099:web:d6f41869ce62fb16fd4f3e"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);