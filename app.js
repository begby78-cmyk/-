import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  update,
  remove,
  onValue,
  query,
  orderByChild,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyA-4EYF_FWttmBPuHttG0Zx0m8jNxZtgL8",
  authDomain: "halilhagi-aebd2.firebaseapp.com",
  projectId: "halilhagi-aebd2",
  storageBucket: "halilhagi-aebd2.firebasestorage.app",
  messagingSenderId: "993373127199",
  appId: "1:993373127199:web:6089432c1009dba646cb2a",
  databaseURL: "https://halilhagi-aebd2-default-rtdb.firebaseio.com",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const todosRef = ref(db, "todos");
const todosQuery = query(todosRef, orderByChild("createdAt"));

const addForm = document.getElementById("addForm");
const todoInput = document.getElementById("todoInput");
const todoList = document.getElementById("todoList");
const emptyHint = document.getElementById("emptyHint");

let todosCache = [];
let editingId = null;

function updateEmptyState() {
  const hasItems = todoList.children.length > 0;
  emptyHint.classList.toggle("is-visible", !hasItems);
}

function renderTodos(todos) {
  todoList.innerHTML = "";
  todos.forEach((item) => {
    todoList.appendChild(createTodoElement(item));
  });
  updateEmptyState();
}

function createTodoElement(item) {
  const li = document.createElement("li");
  li.className = "todo-item";
  li.dataset.id = item.id;

  const span = document.createElement("span");
  span.className = "todo-text";
  span.textContent = item.text;

  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-ghost";
  editBtn.textContent = "수정";
  editBtn.setAttribute("aria-label", "수정");

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger";
  deleteBtn.textContent = "삭제";
  deleteBtn.setAttribute("aria-label", "삭제");

  editBtn.addEventListener("click", () => startEdit(li, item.id));
  deleteBtn.addEventListener("click", () => removeTodo(item.id));

  actions.append(editBtn, deleteBtn);
  li.append(span, actions);
  return li;
}

function startEdit(li, id) {
  const item = todosCache.find((t) => t.id === id);
  if (!item) return;

  editingId = id;
  li.innerHTML = "";
  li.classList.add("todo-item--editing");

  const input = document.createElement("input");
  input.type = "text";
  input.className = "todo-edit-input";
  input.value = item.text;
  input.maxLength = 500;
  input.setAttribute("aria-label", "할 일 수정");

  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "btn btn-primary";
  saveBtn.textContent = "저장";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "btn btn-ghost";
  cancelBtn.textContent = "취소";

  const finish = async (save) => {
    let displayText = item.text;
    if (save) {
      const next = input.value.trim();
      if (next) {
        await update(ref(db, `todos/${id}`), { text: next });
        displayText = next;
      }
    }
    editingId = null;
    if (li.isConnected) {
      li.replaceWith(createTodoElement({ id, text: displayText }));
    }
    updateEmptyState();
  };

  saveBtn.addEventListener("click", () => finish(true));
  cancelBtn.addEventListener("click", () => finish(false));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      finish(true);
    }
    if (e.key === "Escape") {
      e.preventDefault();
      finish(false);
    }
  });

  actions.append(saveBtn, cancelBtn);
  li.append(input, actions);
  input.focus();
  input.select();
}

async function removeTodo(id) {
  await remove(ref(db, `todos/${id}`));
}

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;

  await push(todosRef, {
    text,
    createdAt: serverTimestamp(),
  });
  todoInput.value = "";
});

onValue(
  todosQuery,
  (snapshot) => {
    const items = [];
    snapshot.forEach((child) => {
      items.push({
        id: child.key,
        text: child.val()?.text ?? "",
      });
    });
    items.reverse();
    todosCache = items;
    if (!editingId) {
      renderTodos(todosCache);
    }
  },
  (err) => {
    console.error(err);
    emptyHint.textContent =
      "Realtime Database 연결 오류입니다. databaseURL·규칙·인덱스를 확인하세요.";
    emptyHint.classList.add("is-visible");
  }
);
