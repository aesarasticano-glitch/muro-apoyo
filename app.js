import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  updateDoc,
  increment,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDvH2Cjk9Sd10VM-PivdsxWdr88WHorJwM",
  authDomain: "muro-apoyo.firebaseapp.com",
  projectId: "muro-apoyo",
  storageBucket: "muro-apoyo.firebasestorage.app",
  messagingSenderId: "202266137047",
  appId: "1:202266137047:web:45f8ce723d1c555f533b92"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const notesRef = collection(db, "notas");

// Solo guarda en el navegador qué reacciones ya marcó este usuario
const LOCAL_REACTIONS_KEY = "muro_reacciones_usuario_v1";
let userReactedMap = JSON.parse(localStorage.getItem(LOCAL_REACTIONS_KEY) || "{}");
let selectedColor = "yellow";

const notesGrid = document.getElementById("notesGrid");
const noteInput = document.getElementById("noteInput");
const charCounter = document.getElementById("charCounter");
const composerForm = document.getElementById("composerForm");
const toggleComposerBtn = document.getElementById("toggleComposerBtn");
const colorDots = document.querySelectorAll(".color-dot");

// Escucha las notas públicas en tiempo real
const q = query(notesRef, orderBy("createdAt", "desc"), limit(60));

onSnapshot(q, (snapshot) => {
  notesGrid.innerHTML = "";

  snapshot.forEach((docSnap) => {
    const note = docSnap.data();
    const id = docSnap.id;

    const card = document.createElement("article");
    card.className = `postit ${note.color || "yellow"}`;
    card.style.transform = `rotate(${note.tilt || 0}deg)`;

    const p = document.createElement("p");
    p.className = "postit-text";
    p.textContent = note.text;

    const reactionsRow = document.createElement("div");
    reactionsRow.className = "reactions-row";

    const reactionTypes = [
      { key: "heart", emoji: "❤️" },
      { key: "hug", emoji: "🫂" },
      { key: "pray", emoji: "🙏" }
    ];

    reactionTypes.forEach(({ key, emoji }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const reacted = Boolean(userReactedMap[id]?.[key]);
      btn.className = `reaction-btn ${reacted ? "reacted" : ""}`;
      const count = note.reactions?.[key] || 0;
      btn.innerHTML = `<span>${emoji}</span><span>${count}</span>`;

      btn.addEventListener("click", () => toggleReaction(id, key));
      reactionsRow.appendChild(btn);
    });

    card.appendChild(p);
    card.appendChild(reactionsRow);
    notesGrid.appendChild(card);
  });
});

// Sumar o restar reacción en Firestore
async function toggleReaction(noteId, reactionKey) {
  if (!userReactedMap[noteId]) userReactedMap[noteId] = {};
  const alreadyReacted = Boolean(userReactedMap[noteId][reactionKey]);
  const delta = alreadyReacted ? -1 : 1;

  userReactedMap[noteId][reactionKey] = !alreadyReacted;
  localStorage.setItem(LOCAL_REACTIONS_KEY, JSON.stringify(userReactedMap));

  const noteDoc = doc(db, "notas", noteId);
  await updateDoc(noteDoc, {
    [`reactions.${reactionKey}`]: increment(delta)
  });
}

// Contador de caracteres en tiempo real
noteInput.addEventListener("input", () => {
  charCounter.textContent = `${noteInput.value.length} / 120`;
});

// Selector de color de Post-it
colorDots.forEach((dot) => {
  dot.addEventListener("click", () => {
    colorDots.forEach((d) => d.classList.remove("active"));
    dot.classList.add("active");
    selectedColor = dot.dataset.color;
  });
});

// Mostrar/ocultar formulario inferior
toggleComposerBtn.addEventListener("click", () => {
  composerForm.classList.toggle("collapsed");
  if (!composerForm.classList.contains("collapsed")) {
    noteInput.focus();
  }
});

// Publicar nueva nota en Firebase (sin auto-like inicial)
composerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const cleanText = noteInput.value.trim();
  if (!cleanText || cleanText.length > 120) return;

  const randomTilt = Number((Math.random() * 3 - 1.5).toFixed(1));

  await addDoc(notesRef, {
    text: cleanText,
    color: selectedColor,
    tilt: randomTilt,
    reactions: { heart: 0, hug: 0, pray: 0 },
    createdAt: serverTimestamp()
  });

  noteInput.value = "";
  charCounter.textContent = "0 / 120";
  window.scrollTo({ top: 0, behavior: "smooth" });
});