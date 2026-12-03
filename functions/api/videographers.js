// POST /api/videographers — track videographers we're talking to (admin only, HTTP Basic Auth).
// Form actions: add, update (id + fields), delete (id). Redirects back to /admin#videographers.

const STATUSES = ["Reached out", "Talking", "Quote received", "Booked", "Passed"];

function unauthorized() {
  return new Response("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Jimphi Admin", charset="UTF-8"' },
  });
}

function authed(request, env) {
  const expected = env.ADMIN_PASSWORD;
  const header = request.headers.get("Authorization") || "";
  if (!expected || !header.startsWith("Basic ")) return false;
  try {
    const decoded = atob(header.slice(6));
    return decoded.slice(decoded.indexOf(":") + 1) === expected;
  } catch (_) {
    return false;
  }
}

function field(form, name, max) {
  return (form.get(name) || "").toString().trim().slice(0, max);
}

function cleanUrl(u) {
  if (!u) return "";
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : "";
  } catch (_) {
    return "";
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!authed(request, env)) return unauthorized();

  const form = await request.formData();
  const action = form.get("action");
  const status = STATUSES.includes(form.get("status")) ? form.get("status") : "Reached out";

  if (action === "add") {
    const name = field(form, "name", 120);
    if (name) {
      await env.DB.prepare(
        "INSERT INTO videographers (name, url, contact, quote, status, notes) VALUES (?, ?, ?, ?, ?, ?)"
      )
        .bind(name, cleanUrl(field(form, "url", 500)), field(form, "contact", 200), field(form, "quote", 120), status, field(form, "notes", 2000))
        .run();
    }
  } else if (action === "update") {
    const id = Number(form.get("id"));
    const name = field(form, "name", 120);
    if (Number.isInteger(id) && name) {
      await env.DB.prepare(
        `UPDATE videographers SET name = ?, url = ?, contact = ?, quote = ?, status = ?, notes = ?,
           updated_at = datetime('now') WHERE id = ?`
      )
        .bind(name, cleanUrl(field(form, "url", 500)), field(form, "contact", 200), field(form, "quote", 120), status, field(form, "notes", 2000), id)
        .run();
    }
  } else if (action === "delete") {
    const id = Number(form.get("id"));
    if (Number.isInteger(id)) {
      await env.DB.prepare("DELETE FROM videographers WHERE id = ?").bind(id).run();
    }
  }
  return new Response(null, { status: 303, headers: { Location: "/admin#videographers" } });
}
