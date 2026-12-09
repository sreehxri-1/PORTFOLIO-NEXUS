import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { LOCAL_PORTFOLIO_DATA } from '../data/portfolioData';

const LOCAL_PORTFOLIO_STORAGE_KEY = 'sreehari_jp_nexus_portfolio_v1';
const IS_LOCAL_DEV = import.meta.env.DEV;

function assertLocalDevAllowed() {
  if (!IS_LOCAL_DEV) {
    throw new Error(
      'Local browser storage mutations and local credentials are disabled in production. Configure Supabase Auth and database environment variables.'
    );
  }
}

function cloneLocalPortfolio() {
  return JSON.parse(JSON.stringify(LOCAL_PORTFOLIO_DATA));
}

function getLocalPortfolioStore() {
  try {
    const raw = localStorage.getItem(LOCAL_PORTFOLIO_STORAGE_KEY);
    if (!raw) {
      const initial = cloneLocalPortfolio();
      localStorage.setItem(LOCAL_PORTFOLIO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return cloneLocalPortfolio();
  }
}

function saveLocalPortfolioStore(store) {
  try {
    localStorage.setItem(LOCAL_PORTFOLIO_STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn('Could not persist local portfolio store:', err);
  }
}

function createId(prefix = 'item') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function fetchProfileRecord(includeAdminColumns = false) {
  if (includeAdminColumns) {
    const adminRes = await supabase.from('profiles').select('*').limit(1).maybeSingle();
    if (!adminRes.error) return adminRes;
  }

  const publicViewRes = await supabase.from('public_profiles').select('*').limit(1).maybeSingle();
  if (!publicViewRes.error) return publicViewRes;

  return supabase.from('profiles').select('*').limit(1).maybeSingle();
}

export async function fetchAllPortfolioData(includeMessages = false) {
  if (!isSupabaseConfigured || !supabase) {
    if (import.meta.env.PROD) {
      return {
        mode: 'unconfigured',
        error:
          'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured for this build.',
        data: cloneLocalPortfolio(),
      };
    }
    return { data: getLocalPortfolioStore(), mode: 'local' };
  }

  const queries = [
    fetchProfileRecord(includeMessages),
    supabase.from('education').select('*').order('sort_order', { ascending: true }),
    supabase.from('skills').select('*').order('sort_order', { ascending: true }),
    supabase.from('projects').select('*').order('sort_order', { ascending: true }),
    supabase.from('experiences').select('*').order('sort_order', { ascending: true }),
    supabase.from('creative_works').select('*').order('sort_order', { ascending: true }),
    supabase.from('certificates').select('*').order('sort_order', { ascending: true }),
    supabase.from('media_assets').select('*').order('created_at', { ascending: false }),
  ];

  if (includeMessages) {
    queries.push(
      supabase.from('contact_messages').select('*').order('created_at', { ascending: false })
    );
  }

  const results = await Promise.all(queries);
  const firstErr = results.find((r) => r.error)?.error;
  if (firstErr) {
    throw new Error(`Supabase query failed: ${firstErr.message}`);
  }

  const [
    profileRes,
    eduRes,
    skillsRes,
    projRes,
    expRes,
    creativeRes,
    certRes,
    mediaRes,
    msgRes,
  ] = results;

  const resolvedProfile = profileRes.data
    ? {
        ...profileRes.data,
        orbit_avatar_url:
          profileRes.data.orbit_avatar_url ||
          profileRes.data.website_settings?.orbit_avatar_url ||
          LOCAL_PORTFOLIO_DATA.profile.orbit_avatar_url,
      }
    : LOCAL_PORTFOLIO_DATA.profile;

  return {
    mode: 'supabase',
    data: {
      profile: resolvedProfile,
      education: eduRes.data || [],
      skills: skillsRes.data || [],
      projects: projRes.data || [],
      experiences: expRes.data || [],
      creative_works: creativeRes.data || [],
      certificates: certRes.data || [],
      media_assets: mediaRes.data || [],
      contact_messages: msgRes?.data || [],
    },
  };
}

function sanitizeTimestampFields(payload, nullableFields = [], stripFields = ['created_at', 'updated_at']) {
  for (const field of stripFields) {
    delete payload[field];
  }
  for (const field of nullableFields) {
    if (field in payload && (payload[field] === '' || payload[field] === undefined)) {
      payload[field] = null;
    }
  }
  return payload;
}

export async function saveProfile(profilePayload) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const store = getLocalPortfolioStore();
    store.profile = { ...store.profile, ...profilePayload, updated_at: new Date().toISOString() };
    saveLocalPortfolioStore(store);
    return store.profile;
  }

  const payload = sanitizeTimestampFields({ ...profilePayload }, ['resume_updated_at']);
  const orbitAvatar = payload.orbit_avatar_url;
  delete payload.orbit_avatar_url;
  if ('website_settings' in payload && typeof payload.website_settings === 'object' && payload.website_settings !== null && orbitAvatar !== undefined) {
    payload.website_settings = {
      ...payload.website_settings,
      orbit_avatar_url: orbitAvatar,
    };
  }
  if (!payload.id || payload.id === 'default-profile') {
    delete payload.id;
  }
  if ('avatar_zoom' in payload && (payload.avatar_zoom === '' || payload.avatar_zoom === null)) {
    payload.avatar_zoom = 1;
  }

  const persistProfile = async (body) => {
    const { data: existing } = await supabase.from('profiles').select('id').limit(1).maybeSingle();
    if (existing?.id) {
      return supabase.from('profiles').update(body).eq('id', existing.id).select().single();
    }
    return supabase.from('profiles').insert(body).select().single();
  };

  let { data, error } = await persistProfile(payload);
  // Gracefully support baseline schema.sql if hero_intro migration column hasn't been added yet
  if (error && /hero_intro/i.test(error.message || '')) {
    const fallbackPayload = { ...payload };
    delete fallbackPayload.hero_intro;
    ({ data, error } = await persistProfile(fallbackPayload));
  }
  if (error) throw error;
  return data;
}

export async function upsertCollectionItem(table, item) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const store = getLocalPortfolioStore();
    const list = store[table] || [];
    const idx = list.findIndex((entry) => entry.id === item.id);
    const saved = idx >= 0 ? { ...list[idx], ...item } : { ...item, id: createId(table) };
    if (idx >= 0) {
      list[idx] = saved;
    } else {
      list.push(saved);
    }
    store[table] = list;
    saveLocalPortfolioStore(store);
    return saved;
  }

  const payload = sanitizeTimestampFields({ ...item }, ['reviewed_at']);
  if (table === 'skills') {
    const num = Number(payload.proficiency);
    if (!Number.isFinite(num) || num < 1 || num > 100) {
      payload.proficiency = 85;
    }
  }
  if (table === 'certificates' && !payload.verification_status) {
    payload.verification_status = 'Verified';
  }

  const persistRow = async (body) => {
    const isNewLocal =
      !body.id ||
      String(body.id).startsWith(`${table}-`) ||
      /^(edu|sk|proj|exp|cw|cert)-/.test(String(body.id));
    if (isNewLocal) {
      const insertBody = { ...body };
      delete insertBody.id;
      return supabase.from(table).insert(insertBody).select().single();
    }
    return supabase.from(table).upsert(body).select().single();
  };

  let { data, error } = await persistRow(payload);
  // Gracefully support baseline schema.sql if verification_status column hasn't been migrated yet
  if (error && table === 'certificates' && /verification_status/i.test(error.message || '')) {
    const fallbackPayload = { ...payload };
    delete fallbackPayload.verification_status;
    ({ data, error } = await persistRow(fallbackPayload));
  }
  if (error) throw error;
  return data;
}

export async function publishAllPendingCertificates() {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const store = getLocalPortfolioStore();
    store.certificates = (store.certificates || []).map((c) => ({
      ...c,
      verification_status: c.verification_status === 'Rejected' ? 'Rejected' : 'Verified',
    }));
    saveLocalPortfolioStore(store);
    return true;
  }

  const { error } = await supabase
    .from('certificates')
    .update({
      verification_status: 'Verified',
      reviewed_at: new Date().toISOString(),
    })
    .eq('verification_status', 'Pending');

  if (error) throw error;
  return true;
}

export async function deleteCollectionItem(table, id) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const store = getLocalPortfolioStore();
    store[table] = (store[table] || []).filter((entry) => entry.id !== id);
    saveLocalPortfolioStore(store);
    return true;
  }

  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw error;
  return true;
}

export async function uploadStorageAsset(file, { bucket = 'portfolio-media', folder = 'general', title } = {}) {
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storagePath = `${folder}/${safeName}`;

  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const asset = {
      id: createId('media'),
      title: title || file.name,
      bucket,
      storage_path: storagePath,
      public_url: dataUrl,
      media_type: file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('video/')
          ? 'video'
          : file.type.startsWith('audio/')
            ? 'audio'
            : 'document',
      folder,
      size_bytes: file.size,
      created_at: new Date().toISOString(),
    };

    const store = getLocalPortfolioStore();
    store.media_assets = [asset, ...(store.media_assets || [])];
    saveLocalPortfolioStore(store);
    return asset;
  }

  const { error: uploadError } = await supabase.storage.from(bucket).upload(storagePath, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(storagePath);
  const publicUrl = urlData.publicUrl;

  const mediaType = file.type.startsWith('image/')
    ? 'image'
    : file.type.startsWith('video/')
      ? 'video'
      : file.type.startsWith('audio/')
        ? 'audio'
        : 'document';

  const { data, error } = await supabase
    .from('media_assets')
    .insert({
      title: title || file.name,
      bucket,
      storage_path: storagePath,
      public_url: publicUrl,
      media_type: mediaType,
      folder,
      size_bytes: file.size,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteStorageAsset(asset) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const store = getLocalPortfolioStore();
    store.media_assets = (store.media_assets || []).filter((item) => item.id !== asset.id);
    saveLocalPortfolioStore(store);
    return true;
  }

  if (asset.storage_path && asset.bucket) {
    await supabase.storage.from(asset.bucket).remove([asset.storage_path]);
  }
  const { error } = await supabase.from('media_assets').delete().eq('id', asset.id);
  if (error) throw error;
  return true;
}

export async function submitContactMessage(payload) {
  const entry = {
    name: payload.name.trim(),
    email: payload.email.trim(),
    inquiry_type: payload.inquiry_type || 'General',
    subject: payload.subject.trim(),
    message: payload.message.trim(),
  };

  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const store = getLocalPortfolioStore();
    const saved = {
      ...entry,
      id: createId('msg'),
      status: 'unread',
      created_at: new Date().toISOString(),
    };
    store.contact_messages = [saved, ...(store.contact_messages || [])];
    saveLocalPortfolioStore(store);
    return saved;
  }

  const { error } = await supabase
    .from('contact_messages')
    .insert({ ...entry, status: 'unread' });
  if (error) throw error;
  return { ...entry, status: 'unread' };
}

export async function updateContactMessageStatus(id, status) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevAllowed();
    const store = getLocalPortfolioStore();
    store.contact_messages = (store.contact_messages || []).map((m) =>
      m.id === id ? { ...m, status } : m
    );
    saveLocalPortfolioStore(store);
    return true;
  }

  const { error } = await supabase.from('contact_messages').update({ status }).eq('id', id);
  if (error) throw error;
  return true;
}

export function resetLocalPortfolioData() {
  assertLocalDevAllowed();
  const fresh = cloneLocalPortfolio();
  saveLocalPortfolioStore(fresh);
  return fresh;
}
