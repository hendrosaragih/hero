/* Icon registry for link-tree style links. Shared by the public site and the back office.
   Brand icons: Simple Icons (CDN, pinned). Generic icons: Lucide.
   A link's "icon" may be a key below, or a full https:// image URL for a custom icon. */
(function () {
  var SI = 'https://cdn.jsdelivr.net/npm/simple-icons@13.21.0/icons/';
  var R = {
    linkedin:   { label: 'LinkedIn', si: 'linkedin' },
    github:     { label: 'GitHub', si: 'github' },
    x:          { label: 'X (Twitter)', si: 'x' },
    instagram:  { label: 'Instagram', si: 'instagram' },
    medium:     { label: 'Medium', si: 'medium' },
    soundcloud: { label: 'SoundCloud', si: 'soundcloud' },
    spotify:    { label: 'Spotify', si: 'spotify' },
    youtube:    { label: 'YouTube', si: 'youtube' },
    tiktok:     { label: 'TikTok', si: 'tiktok' },
    threads:    { label: 'Threads', si: 'threads' },
    facebook:   { label: 'Facebook', si: 'facebook' },
    discord:    { label: 'Discord', si: 'discord' },
    telegram:   { label: 'Telegram', si: 'telegram' },
    whatsapp:   { label: 'WhatsApp', si: 'whatsapp' },
    substack:   { label: 'Substack', si: 'substack' },
    kaggle:     { label: 'Kaggle', si: 'kaggle' },
    huggingface:{ label: 'Hugging Face', si: 'huggingface' },
    gitlab:     { label: 'GitLab', si: 'gitlab' },
    tableau:    { label: 'Tableau Public', si: 'tableau' },
    hackerrank: { label: 'HackerRank', si: 'hackerrank' },
    behance:    { label: 'Behance', si: 'behance' },
    dribbble:   { label: 'Dribbble', si: 'dribbble' },
    email:      { label: 'Email', lucide: 'mail' },
    website:    { label: 'Website', lucide: 'globe' },
    blog:       { label: 'Blog', lucide: 'rss' },
    resume:     { label: 'Resume / CV', lucide: 'file-text' },
    calendar:   { label: 'Book a call', lucide: 'calendar' },
    link:       { label: 'Link', lucide: 'link' }
  };
  var attr = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  window.SOCIAL_ICONS = R;
  /* Returns HTML for an icon; cls sets the size (Tailwind classes). */
  window.socialIconHTML = function (key, cls) {
    cls = cls || 'h-4 w-4';
    var k = String(key || '');
    if (/^https:\/\//i.test(k)) return '<img src="' + attr(k) + '" alt="" class="' + cls + ' rounded-sm object-contain" loading="lazy">';
    var e = R[k] || R.link;
    if (e.si) {
      var u = 'url(' + SI + e.si + '.svg)';
      return '<span aria-hidden="true" class="' + cls + ' inline-block shrink-0 bg-current" style="-webkit-mask:' + u + ' center/contain no-repeat;mask:' + u + ' center/contain no-repeat"></span>';
    }
    return '<i data-lucide="' + e.lucide + '" class="' + cls + '"></i>';
  };
})();
