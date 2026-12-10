// Users tab (admins only): add staff accounts, change roles, reset passwords, remove access.
//
// Every user is a Firebase Authentication account plus a record in staff/{uid}
// with role "admin", "staff" or "disabled". Removing access sets the role to
// "disabled" (the account itself can only be deleted in the Firebase console),
// so access can be given back later.
import {
  auth, db, doc, getDocs, setDoc, updateDoc, collection, serverTimestamp, sendPasswordResetEmail, createAccount,
} from "./firebase.js";
import { esc } from "./cards.js";

const $ = (s) => document.querySelector(s);
const ROLES = { admin: "Admin", staff: "Staff", disabled: "No access" };
const AUTH_ERRORS = {
  "auth/email-already-in-use": "This email already has an account. If it was removed from this list, use \"Add an existing account\" with its UID (Firebase console → Authentication → Users).",
  "auth/invalid-email": "That email address is not valid.",
  "auth/weak-password": "The password must be at least 6 characters.",
  "auth/operation-not-allowed": "Email/password sign-in is turned off in Firebase (Authentication → Sign-in method).",
  "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
};
const authMessage = (err) => AUTH_ERRORS[err.code] || err.message;

export function initUsers({ state, toast }) {
  let users = [];
  const me = () => state.user?.uid;

  function fmt(ts) {
    const d = ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
    return d && !isNaN(d) ? d.toLocaleString() : "";
  }

  async function load() {
    $("#user-rows").innerHTML = `<tr><td colspan="6" class="muted">Loading…</td></tr>`;
    try {
      const snap = await getDocs(collection(db, "staff"));
      users = snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
        .sort((a, b) => (a.role === "disabled") - (b.role === "disabled") || String(a.name || a.email || "").localeCompare(String(b.name || b.email || "")));
      render();
    } catch (err) {
      $("#user-rows").innerHTML = `<tr><td colspan="6" class="error">${esc(err.message)}</td></tr>`;
    }
  }

  function render() {
    $("#user-rows").innerHTML = users.map((u) => {
      const self = u.uid === me();
      const off = u.role === "disabled";
      return `<tr data-uid="${esc(u.uid)}" class="${off ? "row-off" : ""}">
        <td><b>${esc(u.name || "")}</b>${self ? ' <span class="tag">you</span>' : ""}<br><span class="muted small" title="UID">${esc(u.uid)}</span></td>
        <td>${esc(u.email || "")}</td>
        <td>${self ? esc(ROLES[u.role] || u.role)
          : `<select data-role>${Object.entries(ROLES).map(([k, n]) => `<option value="${k}" ${k === u.role ? "selected" : ""}>${n}</option>`).join("")}</select>`}</td>
        <td>${esc(fmt(u.lastLoginAt))}</td>
        <td>${esc(fmt(u.createdAt))}${u.createdBy ? `<br><span class="muted small">by ${esc(u.createdBy)}</span>` : ""}</td>
        <td class="actions">
          ${u.email ? `<button class="btn small" data-act="reset">Send password reset</button>` : ""}
          ${self ? "" : off ? `<button class="btn small" data-act="restore">Give access</button>`
            : `<button class="btn small danger" data-act="remove">Remove access</button>`}
        </td>
      </tr>`;
    }).join("") || `<tr><td colspan="6" class="muted">No users.</td></tr>`;
  }

  async function setRole(u, role) {
    try {
      await updateDoc(doc(db, "staff", u.uid), { role, updatedAt: serverTimestamp(), updatedBy: state.user.email });
      u.role = role;
      toast(role === "disabled" ? `${u.email || u.name} can no longer sign in to the system.` : `${u.email || u.name} is now ${ROLES[role]}.`);
    } catch (err) {
      toast("Could not change the role: " + err.message, true);
    }
    render();
  }

  $("#user-rows").addEventListener("change", (e) => {
    if (!e.target.matches("[data-role]")) return;
    const u = users.find((x) => x.uid === e.target.closest("tr").dataset.uid);
    if (u) setRole(u, e.target.value);
  });

  $("#user-rows").addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const u = users.find((x) => x.uid === b.closest("tr").dataset.uid);
    if (!u) return;
    if (b.dataset.act === "remove") {
      if (confirm(`Remove access for ${u.email || u.name}?\n\nThey will not be able to sign in to the system. You can give access back later.`)) setRole(u, "disabled");
    }
    if (b.dataset.act === "restore") setRole(u, "staff");
    if (b.dataset.act === "reset") {
      try {
        await sendPasswordResetEmail(auth, u.email);
        toast(`Password reset email sent to ${u.email}.`);
      } catch (err) {
        toast("Could not send the email: " + authMessage(err), true);
      }
    }
  });

  /* ---------- add user ---------- */
  const randomPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    const a = crypto.getRandomValues(new Uint32Array(10));
    return [...a].map((n) => chars[n % chars.length]).join("");
  };

  $("#btn-user-add").addEventListener("click", () => {
    const f = $("#user-form");
    f.reset();
    f.password.value = randomPassword();
    $("#user-form-error").textContent = "";
    $("#user-created").classList.add("hidden");
    f.classList.remove("hidden");
    $("#dlg-user").showModal();
  });
  $("#btn-user-genpw").addEventListener("click", () => { $("#user-form").password.value = randomPassword(); });

  $("#user-form").addEventListener("submit", async (e) => {
    if (e.submitter?.value !== "save") return;
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim(), email = f.email.value.trim().toLowerCase(), role = f.role.value;
    const existingUid = f.uid.value.trim();
    const btn = e.submitter;
    $("#user-form-error").textContent = "";
    if (users.some((u) => u.email && u.email.toLowerCase() === email && u.role !== "disabled")) {
      $("#user-form-error").textContent = "This email is already a user.";
      return;
    }
    btn.disabled = true;
    try {
      let uid = existingUid;
      if (!uid) uid = await createAccount(email, f.password.value);
      await setDoc(doc(db, "staff", uid), {
        name, email, role, createdAt: serverTimestamp(), createdBy: state.user.email,
      }, { merge: true });
      f.classList.add("hidden");
      $("#user-created").classList.remove("hidden");
      $("#user-created-text").innerHTML = existingUid
        ? `<b>${esc(email)}</b> can now sign in as ${esc(ROLES[role])} with their existing password.`
        : `Account created for <b>${esc(email)}</b> (${esc(ROLES[role])}).<br>Give them this password: <code class="pw">${esc(f.password.value)}</code><br>
           <span class="muted small">They can change it with "Forgot password?" on the sign-in page, or you can send them a reset email from the list.</span>`;
      await load();
    } catch (err) {
      $("#user-form-error").textContent = authMessage(err);
    } finally {
      btn.disabled = false;
    }
  });

  return { open: load };
}
