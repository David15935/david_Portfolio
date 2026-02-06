const year = document.getElementById('year');
if (year) {
    year.textContent = new Date().getFullYear();
}

const revealItems = document.querySelectorAll('.reveal');
const skillBars = document.querySelectorAll('.skill-bar span');
const form = document.getElementById('contact-form');
const statusEl = document.getElementById('form-status');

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

const runTyping = () => {
    const target = document.querySelector('.type-target');
    if (!target) return;
    const text = target.textContent.trim();
    target.textContent = '';
    let i = 0;
    const step = () => {
        target.textContent += text[i];
        i += 1;
        if (i < text.length) {
            setTimeout(step, 35);
        }
    };
    setTimeout(step, 300);
};

const fillSkillBars = () => {
    skillBars.forEach((bar) => {
        const level = bar.getAttribute('data-level');
        if (level) {
            bar.style.width = `${level}%`;
        }
    });
};

const logEvent = async (event) => {
    if (!supabaseClient) return;
    try {
        await supabaseClient.from('logs').insert({
            event,
            user_agent: navigator.userAgent,
            referrer: document.referrer || 'direct'
        });
    } catch (err) {
        // Silent fail to avoid blocking UI
    }
};

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    if (entry.target.id === 'skills') {
                        fillSkillBars();
                    }
                    obs.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.2 }
    );

    revealItems.forEach((item) => observer.observe(item));
} else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
    fillSkillBars();
}

runTyping();

logEvent('page_view');

if (form) {
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!supabaseClient) {
            if (statusEl) {
                statusEl.textContent = 'Missing Supabase config. Add your URL and public key in script.js.';
            }
            return;
        }

        const [nameInput, emailInput, messageInput] = form.querySelectorAll('input, textarea');
        const payload = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            message: messageInput.value.trim()
        };

        if (statusEl) {
            statusEl.textContent = 'Sending...';
        }

        const { error } = await supabaseClient.from('messages').insert(payload);
        if (error) {
            if (statusEl) {
                statusEl.textContent = 'Send failed. Please try again.';
            }
            await logEvent(`message_error:${error.code || 'unknown'}`);
            return;
        }

        form.reset();
        if (statusEl) {
            statusEl.textContent = 'Message sent. Thank you!';
        }
        await logEvent('message_sent');
    });
}
