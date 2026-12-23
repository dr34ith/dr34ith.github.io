---
layout: page
icon: fas fa-user-astronaut
order: 5
custom_header: true
recap_card: true
---

{%- comment -%}
  Topics below are counted from the posts' and logs' own front matter; nothing is typed in by hand.
{%- endcomment -%}
{% assign ab_posts = site.posts | where_exp: 'item', 'item.hidden != true' %}
{% assign ab_cats = ab_posts | map: 'categories' | join: '|' | split: '|' | group_by_exp: 'c', 'c' | sort: 'size' | reverse %}
{% assign ab_logs = site.logs | group_by: 'category' | sort: 'size' | reverse %}
{% assign ab_github = site.social.links | where_exp: 'l', "l contains 'github.com'" | first %}
{% assign ab_ctftime = site.social.links | where_exp: 'l', "l contains 'ctftime.org'" | first %}

<div id="galaxy-bg" aria-hidden="true">
  <div class="galaxy-nebula nebula-1"></div>
  <div class="galaxy-nebula nebula-2"></div>
  <div class="galaxy-nebula nebula-3"></div>
  <canvas id="starfield"></canvas>
</div>

<div class="ab" data-starry-glow>

  <header class="ab-intro">
    <div class="ab-intro__text">
      <h1 class="ab-intro__title" data-typewriter>Hi, I'm Dreaith.</h1>
      <p class="ab-intro__role">Creative&nbsp;Thinker | Lifelong&nbsp;Learner | NBSB&nbsp;by&nbsp;the&nbsp;Blood</p>
    </div>
    <img
      data-plain-img
      class="ab-intro__portrait"
      src="{{ site.avatar | relative_url }}"
      alt="Blue sketch portrait of Dreaith"
      width="512"
      height="512"
    >
  </header>

  <section class="ab-essay" aria-labelledby="ab-goal">
    <div class="ab-essay__head">
      <span class="ab-essay__num" aria-hidden="true">00</span>
      <h2 class="ab-essay__title" id="ab-goal">Current Goal</h2>
    </div>
    <p class="ab-essay__text">
      Pursue blue teaming. My current focus is Development and Defensive Security.
    </p>
  </section>

  <section class="ab-essay" aria-labelledby="ab-practice">
    <div class="ab-essay__head">
      <span class="ab-essay__num" aria-hidden="true">01</span>
      <h2 class="ab-essay__title" id="ab-practice">In practice</h2>
    </div>
    <p class="ab-essay__text">
      Currently working on myself to be more consistent and to believe in
      what I'm capable of. Learning to show up even when motivation decides
      to take a day off.
    </p>
  </section>

  <section class="ab-essay" aria-labelledby="ab-reflection">
    <div class="ab-essay__head">
      <span class="ab-essay__num" aria-hidden="true">02</span>
      <h2 class="ab-essay__title" id="ab-reflection">Reflection</h2>
    </div>
    <p class="ab-essay__text">
      I'm learning to stop measuring my progress against other people.
      Impostor syndrome and comparison can get in the way, but I'd rather
      focus on becoming better than I was yesterday. I document what I
      learn, including the mistakes and messy parts, because progress isn't
      always obvious while it's happening. There's still a lot to learn,
      and I'm okay with that.
    </p>
  </section>

  <div class="ab-meta">
    <section class="ab-meta__col" aria-labelledby="ab-topics">
      <h2 class="ab-meta__title" id="ab-topics">What I document</h2>

      <h3 class="ab-meta__sub">Writeups</h3>
      <ul class="ab-topics">
        {% for c in ab_cats %}
          <li>
            <a href="{{ '/writeups/' | relative_url }}?category={{ c.name | downcase | url_encode }}">
              <span>{{ c.name }}</span><span class="ab-topics__n">{{ c.size }}</span>
            </a>
          </li>
        {% endfor %}
      </ul>

      {% if ab_logs.size > 0 %}
        <h3 class="ab-meta__sub">Logs</h3>
        <ul class="ab-topics">
          {% for t in ab_logs %}
            <li>
              <a href="{{ '/logs/' | relative_url }}?topic={{ t.name | slugify }}">
                <span>{{ t.items.first.categoryLabel | default: t.name }}</span><span class="ab-topics__n">{{ t.size }}</span>
              </a>
            </li>
          {% endfor %}
        </ul>
      {% endif %}

      <h3 class="ab-meta__sub">Medium</h3>
      <a class="ab-medium" href="https://medium.com/@dreaithBlog" target="_blank" rel="noopener noreferrer">
        <img
          data-plain-img
          src="{{ '/assets/img/medium-profile.webp' | relative_url }}"
          alt="Dreaith's Medium blog, with the latest post: Forensics Write-Ups from CyLab Academy"
          width="1198"
          height="376"
          loading="lazy"
        >
        <span class="ab-medium__url">medium.com/@dreaithBlog <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></span>
        <span class="visually-hidden">(opens in a new tab)</span>
      </a>
    </section>

    <section class="ab-meta__col" aria-labelledby="ab-elsewhere">
      <h2 class="ab-meta__title" id="ab-elsewhere">Elsewhere</h2>
      <ul class="ab-links">
        {% if ab_github %}
          <li>
            <a href="{{ ab_github }}" target="_blank" rel="noopener noreferrer">
              <i class="fab fa-github" aria-hidden="true"></i>
              <span class="ab-links__name">GitHub</span>
              <span class="ab-links__url">{{ ab_github | remove: 'https://' }}</span>
              <span class="visually-hidden">(opens in a new tab)</span>
            </a>
          </li>
        {% endif %}
        {% if ab_ctftime %}
          <li>
            <a href="{{ ab_ctftime }}" target="_blank" rel="noopener noreferrer">
              <i class="fas fa-flag" aria-hidden="true"></i>
              <span class="ab-links__name">CTFtime</span>
              <span class="ab-links__url">{{ ab_ctftime | remove: 'https://' }}</span>
              <span class="visually-hidden">(opens in a new tab)</span>
            </a>
          </li>
        {% endif %}
        <li>
          <a href="https://tryhackme.com/p/Dreaith" target="_blank" rel="noopener noreferrer">
            <i class="fas fa-user-secret" aria-hidden="true"></i>
            <span class="ab-links__name">TryHackMe</span>
            <span class="ab-links__url">tryhackme.com/p/Dreaith</span>
            <span class="visually-hidden">(opens in a new tab)</span>
          </a>
        </li>
        <li>
          <a href="https://tryhackme.com/recapme-2026/Dreaith?side=blue" target="_blank" rel="noopener noreferrer">
            <i class="fas fa-chart-line" aria-hidden="true"></i>
            <span class="ab-links__name">TryHackMe Recap 2026</span>
            <span class="ab-links__url">tryhackme.com/recapme-2026/Dreaith</span>
            <span class="visually-hidden">(opens in a new tab)</span>
          </a>
        </li>
        <li>
          <a href="https://profile.hackthebox.com/profile/019cccad-e25a-7200-8be5-6f3646c63d6b" target="_blank" rel="noopener noreferrer">
            <i class="fas fa-cube" aria-hidden="true"></i>
            <span class="ab-links__name">Hack The Box</span>
            <span class="ab-links__url">profile.hackthebox.com</span>
            <span class="visually-hidden">(opens in a new tab)</span>
          </a>
        </li>
      </ul>

      <div class="about-cat" aria-hidden="true">
        <div class="about-cat__body">
          <div class="about-cat__ears">
            <div class="about-cat__ear about-cat__ear--left"></div>
            <div class="about-cat__ear about-cat__ear--right"></div>
          </div>
          <div class="about-cat__face">
            <div class="about-cat__eyes">
              <div class="about-cat__eye about-cat__eye--left"><div class="about-cat__pupil"></div></div>
              <div class="about-cat__eye about-cat__eye--right"><div class="about-cat__pupil"></div></div>
            </div>
            <div class="about-cat__nose"></div>
            <div class="about-cat__mouth"></div>
            <div class="about-cat__whiskers about-cat__whiskers--left"><span></span><span></span><span></span></div>
            <div class="about-cat__whiskers about-cat__whiskers--right"><span></span><span></span><span></span></div>
          </div>
          <div class="about-cat__tail"></div>
        </div>
      </div>
    </section>
  </div>

  <aside class="ab-recap" aria-label="TryHackMe Recap 2026">
    <a href="https://tryhackme.com/recapme-2026/Dreaith?side=blue" target="_blank" rel="noopener noreferrer">
      <img
        data-plain-img
        src="{{ '/assets/img/thm-recap-2026.webp' | relative_url }}"
        alt="TryHackMe Recap 2026 for @Dreaith: 182 rooms completed, 365-day longest streak, top system Linux (67 rooms), signature move web application security, peak month January (31 rooms), maturity In the Wild, CVE alter ego Probllama."
        width="640"
        height="1179"
        loading="lazy"
      >
      <span class="visually-hidden">(opens in a new tab)</span>
    </a>
  </aside>

</div>

<link rel="stylesheet" href="{{ '/assets/css/about-enhance.css' | relative_url }}">
<script src="{{ '/assets/js/typewriter.js' | relative_url }}" defer></script>
<script src="{{ '/assets/js/starfield.js' | relative_url }}"></script>
<script>
  document.addEventListener('DOMContentLoaded', function () {
    initStarfield('starfield');
  });
</script>
