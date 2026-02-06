const year = document.getElementById('year');
if (year) {
    year.textContent = new Date().getFullYear();
}

const loginForm = document.getElementById('admin-login');
const statusEl = document.getElementById('admin-status');
const logoutButton = document.getElementById('admin-logout');
const tableBody = document.querySelector('#messages-table tbody');

const SUPABASE_URL = 'https://your-project-id.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-public-key';
const SUPABASE_CONFIGURED =
    !SUPABASE_URL.includes('your-project-id') &&
    !SUPABASE_ANON_KEY.includes('your-anon-public-key');

let supabaseClient = null;
if (typeof supabase !== 'undefined' && SUPABASE_CONFIGURED) {
    const { createClient } = supabase;
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

const setStatus = (message) => {
    if (statusEl) {
        statusEl.textContent = message;
    }
};

const renderMessages = (rows) => {
    if (!tableBody) return;
    tableBody.innerHTML = '';

    if (!rows || rows.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="4">No messages yet.</td>';
        tableBody.appendChild(row);
        return;
    }

    rows.forEach((item) => {
        const row = document.createElement('tr');
        const date = new Date(item.created_at).toLocaleString();
        row.innerHTML = `
            <td>${date}</td>
            <td>${item.name}</td>
            <td>${item.email}</td>
            <td>${item.message}</td>
        `;
        tableBody.appendChild(row);
    });
};

const loadMessages = async () => {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient
        .from('messages')
        .select('id, created_at, name, email, message')
        .order('created_at', { ascending: false });

    if (error) {
        setStatus('Could not load messages.');
        return;
    }

    renderMessages(data);
};

const ensureAuthUI = async () => {
    if (!supabaseClient) {
        setStatus('Missing Supabase config. Update admin.js.');
        return;
    }

    const { data } = await supabaseClient.auth.getSession();
    if (data?.session) {
        setStatus('Signed in.');
        await loadMessages();
    } else {
        setStatus('Please sign in to view messages.');
    }
};

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!supabaseClient) {
            setStatus('Missing Supabase config. Update admin.js.');
            return;
        }

        const email = document.getElementById('admin-email').value.trim();
        const password = document.getElementById('admin-password').value.trim();
        setStatus('Signing in...');

        const { error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            setStatus('Sign in failed. Check credentials.');
            return;
        }

        setStatus('Signed in.');
        await loadMessages();
    });
}

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        if (!supabaseClient) return;
        await supabaseClient.auth.signOut();
        renderMessages([]);
        setStatus('Signed out.');
    });
}

ensureAuthUI();
