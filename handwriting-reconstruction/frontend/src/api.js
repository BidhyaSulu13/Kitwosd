const API_BASE = '';

async function handleJson(res) {
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      msg = data.detail || data.message || msg;
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }
  return res.json();
}

export async function getHealth() {
  return handleJson(await fetch(`${API_BASE}/api/health`));
}

export async function listSamples() {
  return handleJson(await fetch(`${API_BASE}/api/samples`));
}

export async function uploadVideo(file) {
  const form = new FormData();
  form.append('file', file);
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/upload`, {
      method: 'POST',
      body: form,
    })
  );
}

export async function startSampleSession(sampleName) {
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/from-sample/${encodeURIComponent(sampleName)}`, {
      method: 'POST',
    })
  );
}

export async function getSession(sessionId) {
  return handleJson(await fetch(`${API_BASE}/api/sessions/${sessionId}`));
}

export function getFrameUrl(sessionId, frameIndex) {
  return `${API_BASE}/api/sessions/${sessionId}/frame/${frameIndex}`;
}

export async function updatePaperCorners(sessionId, corners, retrack = true) {
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/${sessionId}/calibrate/corners`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ corners, retrack }),
    })
  );
}

export async function updateBarrelSettings(sessionId, settings) {
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/${sessionId}/calibrate/barrel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    })
  );
}

export async function patchTrackingPoint(sessionId, payload) {
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/${sessionId}/tracking`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  );
}

export async function patchStrokes(sessionId, strokes) {
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/${sessionId}/strokes`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strokes }),
    })
  );
}

export async function patchText(sessionId, text, recomputeAnswer = true) {
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/${sessionId}/text`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, recompute_answer: recomputeAnswer }),
    })
  );
}

export async function reinterpretSession(sessionId, userHint = null) {
  return handleJson(
    await fetch(`${API_BASE}/api/sessions/${sessionId}/reinterpret`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_hint: userHint, force_ai: true }),
    })
  );
}

export function getExportUrl(sessionId, format) {
  return `${API_BASE}/api/sessions/${sessionId}/export/${format}`;
}
