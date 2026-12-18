// POST /api/guests — add, remove, approve, match a guest, or set their RSVP status (admin only, HTTP Basic Auth).
// Used by simple HTML forms on /admin, so it redirects back there.

function normalize(name) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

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

function backToAdmin() {
  return new Response(null, { status: 303, headers: { Location: "/admin" } });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!authed(request, env)) return unauthorized();

  const form = await request.formData();
  const action = form.get("action");

  if (action === "add") {
    const name = (form.get("name") || "").toString().trim().slice(0, 120);
    const email = (form.get("email") || "").toString().trim().slice(0, 200) || null;
    const phone = (form.get("phone") || "").toString().trim().slice(0, 40) || null;
    if (name) {
      await env.DB.prepare(
        "INSERT INTO guests (name, name_key, email, phone) VALUES (?, ?, ?, ?)"
      )
        .bind(name, normalize(name), email, phone)
        .run();
    }
  } else if (action === "status") {
    // RSVP on someone's behalf from /admin: yes / no / clear.
    const id = Number(form.get("id"));
    const value = (form.get("value") || "").toString();
    const g = Number.isInteger(id)
      ? await env.DB.prepare("SELECT id, name FROM guests WHERE id = ?").bind(id).first()
      : null;
    if (g && value === "clear") {
      await env.DB.prepare("DELETE FROM rsvps WHERE guest_id = ?").bind(id).run();
    } else if (g && (value === "yes" || value === "no")) {
      const existing = await env.DB.prepare("SELECT coming FROM rsvps WHERE guest_id = ?").bind(id).first();
      if (!existing) {
        await env.DB.prepare(
          `INSERT INTO rsvps (guest_id, name, coming, competing, arrive, depart, note, game_ideas, rsvp_by, updated_at)
           VALUES (?, ?, ?, NULL, NULL, NULL, 'Marked by Jimmy & Phi', '', NULL, datetime('now'))`
        ).bind(id, g.name, value).run();
      } else if (existing.coming !== value) {
        // Keep their note/ideas; drop trip details that no longer apply when not coming.
        await env.DB.prepare(
          `UPDATE rsvps SET coming = ?,
             competing = CASE WHEN ? = 'no' THEN NULL ELSE competing END,
             arrive = CASE WHEN ? = 'no' THEN NULL ELSE arrive END,
             depart = CASE WHEN ? = 'no' THEN NULL ELSE depart END,
             updated_at = datetime('now')
           WHERE guest_id = ?`
        ).bind(value, value, value, value, id).run();
      }
    }
    return new Response(null, { status: 303, headers: { Location: "/admin#guests" } });
  } else if (action === "approve") {
    // Keep an unlisted sign-up as a brand-new guest.
    const id = Number(form.get("id"));
    if (Number.isInteger(id)) {
      await env.DB.prepare("UPDATE guests SET unlisted = 0 WHERE id = ?").bind(id).run();
    }
  } else if (action === "match") {
    // Fold an unlisted sign-up into a guest on the invite list.
    const from = Number(form.get("id"));
    const into = Number(form.get("into"));
    if (Number.isInteger(from) && Number.isInteger(into) && from !== into) {
      const src = await env.DB.prepare("SELECT id, name, name_key, email, phone FROM guests WHERE id = ? AND unlisted = 1").bind(from).first();
      const dst = await env.DB.prepare("SELECT id, name FROM guests WHERE id = ?").bind(into).first();
      if (src && dst) {
        const srcRsvp = await env.DB.prepare("SELECT id FROM rsvps WHERE guest_id = ?").bind(from).first();
        const stmts = [];
        if (srcRsvp) {
          // The sign-up's own answers win over anything already on the list entry.
          stmts.push(env.DB.prepare("DELETE FROM rsvps WHERE guest_id = ?").bind(into));
          stmts.push(env.DB.prepare("UPDATE rsvps SET guest_id = ?, name = ? WHERE guest_id = ?").bind(into, dst.name, from));
        }
        stmts.push(env.DB.prepare("UPDATE rsvps SET rsvp_by = ? WHERE rsvp_by = ?").bind(into, from));
        stmts.push(env.DB.prepare(
          "UPDATE guests SET email = COALESCE(email, ?), phone = COALESCE(phone, ?) WHERE id = ?"
        ).bind(src.email, src.phone, into));
        stmts.push(env.DB.prepare(
          "INSERT INTO guest_aliases (name_key, guest_id) VALUES (?, ?) ON CONFLICT(name_key) DO UPDATE SET guest_id = excluded.guest_id"
        ).bind(src.name_key, into));
        stmts.push(env.DB.prepare("UPDATE guest_aliases SET guest_id = ? WHERE guest_id = ?").bind(into, from));
        stmts.push(env.DB.prepare("DELETE FROM guests WHERE id = ?").bind(from));
        await env.DB.batch(stmts);
      }
    }
  } else if (action === "delete") {
    const id = Number(form.get("id"));
    if (Number.isInteger(id)) {
      await env.DB.prepare("DELETE FROM guests WHERE id = ?").bind(id).run();
    }
  }
  return backToAdmin();
}
