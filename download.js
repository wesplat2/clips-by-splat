{
const copy = document.getElementById('copy'), hash = document.getElementById('hash');
copy.addEventListener('click', async () => {
  let done = true;
  try { await navigator.clipboard.writeText(hash.textContent); } catch { done = false; getSelection().selectAllChildren(hash); }
  copy.textContent = done ? 'Copied' : 'Selected. Press Ctrl+C';
  setTimeout(() => copy.textContent = 'Copy checksum', 2500);
});
}
