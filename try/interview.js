(() => {
'use strict';

// The clipboard is built only from these two choices. No memorial or account data.
function legacyInterviewPrompt(kind,complete){
 const living=kind==='living';
 const opening=living?
  'I am creating a Living Legacy for Beyond the Dates. Interview me about my own life or someone living who wants their story told. Your entire first reply must be “Are you telling your own story or someone else’s?” Wait for my answer. If I have not already given a name, ask separately what to call the person. A nickname is fine. Count each question toward the interview limit. Use first person when I tell my own story and third person when I tell someone else’s. Keep the story open to the future.':
  'I am creating an In Memory tribute for Beyond the Dates. Gently interview me about a loved one who has passed away. First ask what I called them. Write about them in the third person, using the name I prefer. Honor their life without assuming how I feel, what I believe or how they died.';
 const themes=living?
  ['a vivid everyday moment, a turning point, a person who shaped this life and a hope for the future',
   'childhood, the places that feel like home, friendships, family or chosen family, work, traditions, turning points, small joys, lessons learned, dreams and a message for the next generation']:
  ['an everyday habit, a favorite memory, a meaningful milestone and what I want people to remember',
   'early years, home, relationships, work, interests, familiar sayings, acts of kindness, traditions, milestones, a moment that still makes me smile and what I want future generations to remember'];
 return [opening,
  (complete?'Give me a complete interview of up to 12 questions, including any follow-ups.':'Give me a short interview of up to 5 questions, including any follow-ups.')+' Ask one question at a time and wait for my answer. I may speak or type, skip a question, pause, correct an answer or say “finish” at any point. Start with the question above. Let my answers guide you. You could explore '+themes[complete?1:0]+'.'+(complete?' A date can be its own question when useful.':' Invite a year or date when it fits a memory.'),
  ...(complete?['Count the opening as question 1. From the second question onward, label each turn “Question N of 12”. Ask exactly one short, single-topic question per turn with exactly one question mark. Never combine two requests, add a second question, or restate a question in different words. Each follow-up uses the next number. A skipped question still counts. After my answer to question 12, go straight to the five sections without asking for confirmation or another question.']:[]),
  'Use only what I share in this conversation. Preserve my wording and specific details. Never invent dates, family connections, quotes, beliefs or events. Do not request passwords, account details, codes, addresses or private information about children. Leave out anything I say is private.',
  'When I say “finish” or we reach the limit, stop interviewing. Write five clearly labeled sections in plain text that I can copy separately. Do not use tables. Omit unsupported details. Leave a section empty if needed.',
  '1. Life Story — '+(complete?'Write up to 5 short paragraphs':'Write one or two short paragraphs')+' in a warm, natural voice. Use everyday details instead of clichés.\n2. Timeline — Put events in order. For each, give a short title, date or year only if known, and brief details on separate lines. Keep undated memories separate.\n3. Family Tree — List only the relationships I confirmed.\n4. Written Memories — Give each memory a short title and its own paragraph.\n5. Tribute — Write one sentence that sounds like me.',
  'After the five sections, flag uncertain spellings, dates and relationships for me to check before sharing. Offer to revise any section. Begin with just the first question.'].join('\n\n');
}

function element(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function action(cls, text, fn) {
  const btn = element('button', cls, text);
  btn.type = 'button';
  btn.addEventListener('click', fn);
  return btn;
}

function external(label, path, cls) {
  const link = element('a', cls, label);
  link.href = 'https://chatgpt.com/' + path;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  const arrow = element('span', 'ti-arrow');
  arrow.setAttribute('aria-hidden','true');
  link.append(arrow);
  link.setAttribute('aria-label', label + ' (opens separately)');
  return link;
}

function mount(container, kind, back, { timed = true } = {}) {
  const living = kind === 'living';
  const panel = element('section', 'ti-guide');
  panel.setAttribute('aria-label', 'Legacy Interview instructions');
  const type = element('p', 'ti-kind', living ? 'Living Legacy' : 'In Memory');
  panel.append(type, element('p', 'ti-intro', living
    ? 'Talk about your life or help someone living tell their story.'
    : 'Remember a loved one through moments you shared.'));
  const steps = element('ol', 'ti-steps');
  panel.append(steps);
  function step(title) {
    const item = element('li', 'ti-step');
    const h = element('h3', 'ti-heading', title);
    const count = element('span','ti-number',String(steps.children.length + 1));
    count.setAttribute('aria-hidden', 'true');
    h.prepend(count);
    item.append(h);
    steps.append(item);
    return item;
  }

  const first = step('Choose your interview');
  const choices = element('div','ti-choices');
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','Interview length');
  const status = element('p', 'ti-status');
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  const manual = element('details', 'ti-manual');
  const field = element('textarea','ti-prompt');
  field.readOnly = true;
  field.autocomplete = 'off';
  field.spellcheck = false;
  field.rows = 6;
  field.setAttribute('aria-label','Interview prompt');
  function selectPrompt() {
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    field.scrollTop = 0;
  }
  manual.append(element('summary', 'ti-summary', 'Read or copy the prompt by hand'),
    field, action('ti-select secondary','Select all text',selectPrompt));

  let complete = false;
  function choose(long) {
    complete = long;
    short.setAttribute('aria-pressed', String(!complete));
    full.setAttribute('aria-pressed', String(complete));
    field.value = legacyInterviewPrompt(kind, complete);
    manual.open = false;
    status.textContent = '';
  }
  function option(label,count,long) {
    const btn = action('ti-choice', '', () => choose(long));
    const detail = 'up to ' + count + ' questions';
    btn.setAttribute('aria-label', label + ' interview, ' + detail);
    btn.append(element('strong','ti-length',label), element('span','ti-count','Up to ' + count + ' questions'));
    return btn;
  }
  const short = option('Short',5,false);
  const full = option('Complete',12,true);
  choices.append(short,full);
  choose(false);
  const copy = action('ti-copy gold','Copy interview prompt',async () => {
    if (copy.disabled) return;
    copy.disabled = short.disabled = full.disabled = true;
    try {
      await navigator.clipboard.writeText(field.value);
      if (!panel.isConnected) return;
      status.textContent = (complete ? 'Complete' : 'Short') + ' prompt copied. Paste it into a new chat.';
    } catch {
      if (!panel.isConnected) return;
      manual.open = true;
      status.textContent = 'Copy by hand instead. Select the text below, then choose Copy on your device.';
      selectPrompt();
    } finally {
      copy.disabled = short.disabled = full.disabled = false;
    }
  });
  first.append(choices,copy,status,manual);

  const second = step('Start a new chat');
  const note = element('p','ti-note');
  note.append(element('strong',null,'Keep this tab open. '), (timed ? 'Return within 30 minutes. ' : '') + 'Your preview has no autosave and clears on refresh.');
  second.append(element('p','ti-text','Paste the prompt into a new ChatGPT chat and send it. Type, tap the microphone to dictate or use Voice to talk. Say “skip” or “finish” anytime.'),
    element('p','ti-privacy','Only the prompt is copied. Keep private details out of ChatGPT. Clearing your preview won’t erase that separate chat.'),
    note, external('Open ChatGPT','','ti-open'), external('Get the app for iPhone or Android','download/','ti-app'));

  const third = step('Bring your story back');
  const tips = element('p','ti-text');
  tips.append('Check the names, dates and details. Copy just the ', element('strong',null,'Life Story'),
    ' section, then return here and paste it in the story box.');
  third.append(tips,action('ti-back secondary','Return to Life Story', () => back()));
  container.replaceChildren(panel);
}

window.TryInterview = Object.freeze({ mount });
})();
