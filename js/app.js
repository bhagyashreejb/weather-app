/* ==========================================================================
   SKYCRED · Weather
   One static page, one API call, one verdict. Vanilla JS, no build step.
   ========================================================================== */

(function () {
  'use strict';

  var API_ENDPOINT = 'https://api.weatherapi.com/v1/current.json';
  var API_KEY = (window.SKYCRED_CONFIG && window.SKYCRED_CONFIG.WEATHER_API_KEY) || '';
  var DEFAULT_CITY = 'Mumbai';
  var POPULAR_CITIES = [
    'Mumbai',
    'Delhi',
    'Bengaluru',
    'Hyderabad',
    'Chennai',
    'Kolkata',
    'Pune',
    'Ahmedabad',
    'New York',
    'London'
  ];

  var els = {
    form: document.getElementById('search-form'),
    input: document.getElementById('city-input'),
    chips: document.getElementById('chips'),
    status: document.getElementById('status'),
    card: document.getElementById('weather-card'),
    cityName: document.getElementById('city-name'),
    cityMeta: document.getElementById('city-meta'),
    temp: document.getElementById('temp-value'),
    condition: document.getElementById('condition-text'),
    feels: document.getElementById('feels-like'),
    icon: document.getElementById('condition-icon'),
    mood: document.getElementById('mood'),
    moodEmoji: document.getElementById('mood-emoji'),
    moodLabel: document.getElementById('mood-label'),
    moodAdvice: document.getElementById('mood-advice'),
    humidity: document.getElementById('stat-humidity'),
    wind: document.getElementById('stat-wind'),
    uv: document.getElementById('stat-uv'),
    localTime: document.getElementById('local-time'),
    tz: document.getElementById('tz-id'),
    jsonSection: document.getElementById('json-section'),
    jsonBox: document.getElementById('json-box'),
    copyBtn: document.getElementById('copy-btn'),
    tabs: Array.prototype.slice.call(document.querySelectorAll('.tab'))
  };

  var state = {
    data: null,
    activeTab: 'formatted'
  };

  /* ------------------------------------------------------------------------
     Mood engine — first matching rule wins, in this exact order.
     ------------------------------------------------------------------------ */

  function getMood(tempC, humidity, windKph) {
    if (tempC >= 36) {
      return { tone: 'hot', emoji: '🔥', label: 'Scorching Mode', advice: 'Blazing hot — hydrate and stay indoors.' };
    }
    if (tempC <= 8) {
      return { tone: 'cold', emoji: '🥶', label: 'Freeze Frame', advice: 'Bone-chilling cold — bundle up tight.' };
    }
    if (tempC >= 20 && tempC <= 28 && humidity < 60 && windKph < 15) {
      return { tone: 'bliss', emoji: '😎', label: 'Blissful & Breezy', advice: 'Textbook perfect weather — go outside.' };
    }
    if (humidity >= 80) {
      return { tone: 'humid', emoji: '💦', label: 'Sticky Situation', advice: 'Heavy, humid air — expect some sweat.' };
    }
    if (windKph >= 30) {
      return { tone: 'windy', emoji: '🌪️', label: 'Wild & Windy', advice: 'Strong gusts — hold onto your hat.' };
    }
    if (tempC > 28) {
      return { tone: 'warm', emoji: '☀️', label: 'Warm & Sunny', advice: 'Pleasant warmth, light layers work.' };
    }
    if (tempC < 20) {
      return { tone: 'cool', emoji: '🧥', label: 'Cool & Crisp', advice: 'A light jacket will serve you well.' };
    }
    return { tone: 'mild', emoji: '🙂', label: 'Mild Mood', advice: 'Nothing extreme — a balanced day ahead.' };
  }

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */

  function buildChips() {
    POPULAR_CITIES.forEach(function (city) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = city;
      chip.setAttribute('data-city', city);
      chip.addEventListener('click', function () {
        els.input.value = city;
        setActiveChip(city);
        fetchWeather(city);
      });
      els.chips.appendChild(chip);
    });
  }

  function setActiveChip(city) {
    var chips = els.chips.querySelectorAll('.chip');
    Array.prototype.forEach.call(chips, function (chip) {
      chip.classList.toggle('is-active', chip.getAttribute('data-city') === city);
    });
  }

  function clearActiveChips() {
    var chips = els.chips.querySelectorAll('.chip');
    Array.prototype.forEach.call(chips, function (chip) {
      chip.classList.remove('is-active');
    });
  }

  function showLoading(city) {
    els.card.hidden = true;
    els.card.classList.remove('card-enter');
    els.jsonSection.hidden = true;
    els.status.hidden = false;
    els.status.className = 'status is-loading';
    els.status.textContent = '';

    var spinner = document.createElement('span');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');

    var text = document.createElement('span');
    text.textContent = 'Fetching weather for ' + city + '…';

    els.status.appendChild(spinner);
    els.status.appendChild(text);
  }

  function showError(message) {
    els.card.hidden = true;
    els.jsonSection.hidden = true;
    els.status.hidden = false;
    els.status.className = 'status is-error';
    els.status.textContent = message;
  }

  function renderCard(data) {
    var location = data.location || {};
    var current = data.current || {};
    var meta = [location.region, location.country].filter(Boolean).join(', ');
    var mood = getMood(current.temp_c, current.humidity, current.wind_kph);

    els.cityName.textContent = location.name || '';
    els.cityMeta.textContent = meta;

    els.temp.textContent = Math.round(current.temp_c);
    els.condition.textContent = current.condition ? current.condition.text : '';
    els.feels.textContent = 'Feels like ' + Math.round(current.feelslike_c) + '°C';

    var iconSrc = current.condition && current.condition.icon;
    if (iconSrc) {
      els.icon.src = iconSrc.indexOf('//') === 0 ? 'https:' + iconSrc : iconSrc;
      els.icon.alt = current.condition.text || 'Current condition';
      els.icon.hidden = false;
    } else {
      els.icon.removeAttribute('src');
      els.icon.hidden = true;
    }

    els.mood.setAttribute('data-tone', mood.tone);
    els.moodEmoji.textContent = mood.emoji;
    els.moodLabel.textContent = mood.label;
    els.moodAdvice.textContent = mood.advice;

    els.humidity.textContent = current.humidity;
    els.wind.textContent = current.wind_kph;
    els.uv.textContent = current.uv;

    els.localTime.textContent = 'Local time: ' + (location.localtime || '—');
    els.tz.textContent = location.tz_id || '';
  }

  /* ------------------------------------------------------------------------
     JSON viewer
     ------------------------------------------------------------------------ */

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function highlightJson(json) {
    var escaped = escapeHtml(json);
    return escaped.replace(
      /("(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      function (match) {
        var cls = 'j-num';
        if (/^"/.test(match)) {
          cls = /:\s*$/.test(match) ? 'j-key' : 'j-str';
        } else if (/true|false/.test(match)) {
          cls = 'j-bool';
        } else if (/null/.test(match)) {
          cls = 'j-null';
        }
        return '<span class="' + cls + '">' + match + '</span>';
      }
    );
  }

  function currentJsonText() {
    if (!state.data) return '';
    return state.activeTab === 'raw'
      ? JSON.stringify(state.data)
      : JSON.stringify(state.data, null, 2);
  }

  function renderJson() {
    var text = currentJsonText();
    if (state.activeTab === 'raw') {
      els.jsonBox.textContent = text;
    } else {
      els.jsonBox.innerHTML = highlightJson(text);
    }
    els.jsonBox.scrollTop = 0;
  }

  function selectTab(name) {
    state.activeTab = name;
    els.tabs.forEach(function (tab) {
      var isActive = tab.getAttribute('data-tab') === name;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    var activeTab = els.tabs.filter(function (tab) {
      return tab.getAttribute('data-tab') === name;
    })[0];
    if (activeTab) {
      els.jsonBox.setAttribute('aria-labelledby', activeTab.id);
    }
    renderJson();
  }

  var copyTimer = null;

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.width = '1px';
    area.style.height = '1px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function handleCopy() {
    var text = currentJsonText();
    if (!text) return;

    copyToClipboard(text).then(function (ok) {
      if (ok) {
        els.copyBtn.classList.add('is-copied');
        els.copyBtn.textContent = 'Copied!';
      } else {
        // Clipboard blocked (e.g. embedded webview): select the JSON so the
        // user can copy it with the keyboard instead.
        selectJsonBox();
        els.copyBtn.classList.remove('is-copied');
        els.copyBtn.textContent = 'Press Ctrl+C';
      }
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        els.copyBtn.classList.remove('is-copied');
        els.copyBtn.textContent = 'Copy';
      }, ok ? 1200 : 2400);
    });
  }

  function selectJsonBox() {
    var range = document.createRange();
    range.selectNodeContents(els.jsonBox);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  /* ------------------------------------------------------------------------
     Fetch + state machine
     ------------------------------------------------------------------------ */

  function fetchWeather(city) {
    var query = String(city == null ? '' : city).trim();
    if (!query) return;

    if (!API_KEY) {
      showError('Missing WeatherAPI key — add it to js/config.js.');
      return;
    }

    showLoading(query);

    var url = API_ENDPOINT + '?key=' + encodeURIComponent(API_KEY) + '&q=' + encodeURIComponent(query);

    fetch(url)
      .then(function (response) {
        return response.json().then(function (data) {
          return { response: response, data: data };
        }, function () {
          throw new Error('NON_JSON_RESPONSE');
        });
      })
      .then(function (result) {
        var data = result.data;
        if (!result.response.ok || (data && data.error)) {
          var message = data && data.error && data.error.message
            ? data.error.message
            : 'Request failed (HTTP ' + result.response.status + ').';
          showError(message);
          return;
        }
        renderSuccess(data);
      })
      .catch(function () {
        showError('Network error — could not reach the weather service.');
      });
  }

  function renderSuccess(data) {
    state.data = data;
    state.activeTab = 'formatted';

    els.tabs.forEach(function (tab) {
      var isActive = tab.getAttribute('data-tab') === 'formatted';
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    els.jsonBox.setAttribute('aria-labelledby', 'tab-formatted');

    renderCard(data);
    renderJson();

    els.status.hidden = true;
    els.status.className = 'status';
    els.status.textContent = '';

    els.card.hidden = false;
    els.jsonSection.hidden = false;

    els.card.classList.remove('card-enter');
    void els.card.offsetWidth;
    els.card.classList.add('card-enter');
  }

  /* ------------------------------------------------------------------------
     Events + boot
     ------------------------------------------------------------------------ */

  els.form.addEventListener('submit', function (event) {
    event.preventDefault();
    var query = els.input.value.trim();
    if (!query) return;
    clearActiveChips();
    fetchWeather(query);
  });

  els.tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      selectTab(tab.getAttribute('data-tab'));
    });
  });

  els.copyBtn.addEventListener('click', handleCopy);

  els.icon.addEventListener('error', function () {
    els.icon.hidden = true;
  });

  buildChips();
  setActiveChip(DEFAULT_CITY);
  fetchWeather(DEFAULT_CITY);
})();
