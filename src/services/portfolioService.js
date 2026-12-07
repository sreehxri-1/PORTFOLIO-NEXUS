import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { SEED_PORTFOLIO_DATA } from '../data/seedData';

const DEMO_STORAGE_KEY = 'sreehari_land_nexus_store_v2';
const IS_LOCAL_DEV = import.meta.env.DEV;

function assertLocalDevDemoAllowed() {
  if (!IS_LOCAL_DEV) {
    throw new Error(
      'Demo storage and local credentials are disabled in production. Configure Supabase Auth and database environment variables.'
    );
  }
}

function cloneSeed() {
  return JSON.parse(JSON.stringify(SEED_PORTFOLIO_DATA));
}

function getDemoStore() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const initial = cloneSeed();
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return cloneSeed();
  }
}

function saveDemoStore(store) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn('Could not persist demo store:', err);
  }
}

function createId(prefix = 'item') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function fetchAllPortfolioData(includeMessages = false) {
  if (!isSupabaseConfigured || !supabase) {
    if (import.meta.env.PROD) {
      return {
        mode: 'unconfigured',
        error:
          'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured for this production build.',
        data: getDemoStore(),
      };
    }
    return { data: getDemoStore(), mode: 'demo' };
  }

  const queries = [
    supabase.from('profiles').select('*').limit(1).maybeSingle(),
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

  return {
    mode: 'supabase',
    data: {
      profile: profileRes.data || SEED_PORTFOLIO_DATA.profile,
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

export async function saveProfile(profilePayload) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevDemoAllowed();
    const store = getDemoStore();
    store.profile = { ...store.profile, ...profilePayload, updated_at: new Date().toISOString() };
    saveDemoStore(store);
    return store.profile;
  }

  const payload = { ...profilePayload };
  if (!payload.id || payload.id === 'default-profile') {
    delete payload.id;
  }

  const { data: existing } = await supabase.from('profiles').select('id').limit(1).maybeSingle();
  if (existing?.id) {
    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase.from('profiles').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function upsertCollectionItem(table, item) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevDemoAllowed();
    const store = getDemoStore();
    const list = store[table] || [];
    const idx = list.findIndex((entry) => entry.id === item.id);
    const saved = idx >= 0 ? { ...list[idx], ...item } : { ...item, id: createId(table) };
    if (idx >= 0) {
      list[idx] = saved;
    } else {
      list.push(saved);
    }
    store[table] = list;
    saveDemoStore(store);
    return saved;
  }

  const payload = { ...item };
  const isNewLocal = !payload.id || String(payload.id).startsWith(`${table}-`) || /^(edu|sk|proj|exp|cw|cert)-/.test(String(payload.id));
  if (isNewLocal) {
    delete payload.id;
    const { data, error } = await supabase.from(table).insert(payload).select().single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase.from(table).upsert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteCollectionItem(table, id) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevDemoAllowed();
    const store = getDemoStore();
    store[table] = (store[table] || []).filter((entry) => entry.id !== id);
    saveDemoStore(store);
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
    assertLocalDevDemoAllowed();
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

    const store = getDemoStore();
    store.media_assets = [asset, ...(store.media_assets || [])];
    saveDemoStore(store);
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
    assertLocalDevDemoAllowed();
    const store = getDemoStore();
    store.media_assets = (store.media_assets || []).filter((item) => item.id !== asset.id);
    saveDemoStore(store);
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
    assertLocalDevDemoAllowed();
    const store = getDemoStore();
    const saved = {
      ...entry,
      id: createId('msg'),
      status: 'unread',
      created_at: new Date().toISOString(),
    };
    store.contact_messages = [saved, ...(store.contact_messages || [])];
    saveDemoStore(store);
    return saved;
  }

  const { data, error } = await supabase.from('contact_messages').insert(entry).select().single();
  if (error) throw error;
  return data;
}

export async function updateContactMessageStatus(id, status) {
  if (!isSupabaseConfigured || !supabase) {
    assertLocalDevDemoAllowed();
    const store = getDemoStore();
    store.contact_messages = (store.contact_messages || []).map((m) =>
      m.id === id ? { ...m, status } : m
    );
    saveDemoStore(store);
    return true;
  }

  const { error } = await supabase.from('contact_messages').update({ status }).eq('id', id);
  if (error) throw error;
  return true;
}

export function resetDemoData() {
  assertLocalDevDemoAllowed();
  const fresh = cloneSeed();
  saveDemoStore(fresh);
  return fresh;
}
