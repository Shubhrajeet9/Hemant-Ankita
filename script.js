/* ============================================
   BHAI KI SHADI — Magazine Wedding Site
   Script: Google Drive Integration, Gallery,
           Lightbox, Scroll Animations
   ============================================ */

(() => {
  'use strict';

  // ─── CONFIG ─────────────────────────────────
  const GDRIVE_FOLDER_ID = '1mUGJg_2GSgNpJl33BDEyirBdD5u1Hn_s';

  // Build a Google Drive thumbnail/image URL
  const gdriveImgUrl = (id, width = 1600) =>
    `https://lh3.googleusercontent.com/d/${id}=w${width}`;

  // Fallback URL if lh3 doesn't work
  const gdriveFallbackUrl = (id) =>
    `https://drive.google.com/uc?export=view&id=${id}`;

  // ─── STATE ──────────────────────────────────
  let allImages = [];   // { id, name, url, thumbUrl }
  let lightboxIdx = 0;

  // ─── DOM REFS ───────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const loader = $('#loader');
  const coverSection = $('#cover');
  const heroBgImg = $('#heroBgImg');
  const galleryGrid = $('#galleryGrid');
  const galleryEmpty = $('#galleryEmpty');
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const lightboxCounter = $('#lightboxCounter');

  // ─── GOOGLE DRIVE: FETCH FILE LIST ──────────
  // Uses an undocumented but widely-used approach:
  // Fetch the shared folder HTML page and parse file IDs from it.
  // Fallback: we parse the Google Drive embed page.

  async function fetchDriveFiles() {
    try {
      // Approach: Use Google Drive's embed file listing
      // This fetches a page that lists all files in a shared folder
      const url = `https://drive.google.com/embeddedfolderview?id=${GDRIVE_FOLDER_ID}#grid`;
      const resp = await fetch(url);
      const html = await resp.text();

      // Parse file IDs from the HTML
      // Google Drive embed pages contain file entries with IDs
      const fileIdPattern = /\["([a-zA-Z0-9_-]{25,})"/g;
      const ids = new Set();
      let match;
      while ((match = fileIdPattern.exec(html)) !== null) {
        ids.add(match[1]);
      }

      // Filter out the folder ID itself
      ids.delete(GDRIVE_FOLDER_ID);

      if (ids.size > 0) {
        return [...ids].map((id, i) => ({
          id,
          name: `Photo ${i + 1}`,
          url: gdriveImgUrl(id, 1920),
          thumbUrl: gdriveImgUrl(id, 800),
        }));
      }

      // Second approach: try direct export pattern
      return await fetchDriveFilesAlt();

    } catch (err) {
      console.warn('Primary fetch failed, trying alternative...', err);
      return await fetchDriveFilesAlt();
    }
  }

  // Alternative: parse from the normal shared folder page
  async function fetchDriveFilesAlt() {
    try {
      const url = `https://drive.google.com/drive/folders/${GDRIVE_FOLDER_ID}?usp=sharing`;
      const resp = await fetch(url);
      const html = await resp.text();

      // Look for file ID patterns in the page data
      // Google embeds JSON data with file entries
      const ids = new Set();

      // Pattern 1: data attribute IDs
      const patterns = [
        /data-id="([a-zA-Z0-9_-]{25,})"/g,
        /"([a-zA-Z0-9_-]{28,44})"/g,
      ];

      for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(html)) !== null) {
          const id = match[1];
          if (id !== GDRIVE_FOLDER_ID && id.length >= 25 && id.length <= 44) {
            ids.add(id);
          }
        }
      }

      ids.delete(GDRIVE_FOLDER_ID);

      if (ids.size > 0) {
        return [...ids].map((id, i) => ({
          id,
          name: `Photo ${i + 1}`,
          url: gdriveImgUrl(id, 1920),
          thumbUrl: gdriveImgUrl(id, 800),
        }));
      }

      return [];
    } catch (err) {
      console.warn('Alternative fetch also failed.', err);
      return [];
    }
  }

  // ─── RENDER GALLERY ─────────────────────────
  function renderGallery(images) {
    galleryGrid.innerHTML = '';

    if (images.length === 0) {
      galleryEmpty.style.display = 'block';
      galleryEmpty.innerHTML = `
        <p>Couldn't auto-load photos from Google Drive (CORS restriction).</p>
        <p style="margin-top:12px; font-size:0.75rem; color:var(--text-muted);">
          Open the browser console for instructions on adding images manually.
        </p>
      `;
      console.info(
        '%c📸 To add photos manually:%c\n' +
        '1. Open your Google Drive folder\n' +
        '2. Right-click each image → "Get link" → Copy the file ID from the URL\n' +
        '3. In script.js, add image IDs to the MANUAL_IMAGE_IDS array\n' +
        '   Example: const MANUAL_IMAGE_IDS = ["abc123...", "def456..."];',
        'font-weight:bold; font-size:14px; color:#c9a84c;',
        'font-size:12px; color:#bbb;'
      );
      return;
    }

    galleryEmpty.style.display = 'none';

    images.forEach((img, i) => {
      const item = document.createElement('div');
      item.className = 'gallery-item reveal-scale';
      item.style.transitionDelay = `${(i % 8) * 0.05}s`;
      item.innerHTML = `
        <img src="${img.thumbUrl}" alt="${img.name}" loading="lazy"
             onerror="this.parentElement.style.display='none'" />
        <div class="gallery-item__overlay">
          <span>${img.name}</span>
        </div>
      `;
      item.addEventListener('click', () => openLightbox(i));
      galleryGrid.appendChild(item);
    });

    // Re-init scroll observer for new items
    observeRevealElements();
  }

  // ─── COVER IMAGE ──────────────────────────
  function initCover() {
    // Cover image is hardcoded in HTML, just add loaded class when it loads
    if (heroBgImg.complete && heroBgImg.naturalWidth > 0) {
      coverSection.classList.add('loaded');
    } else {
      heroBgImg.onload = () => coverSection.classList.add('loaded');
    }
  }

  // ─── PAGE INDICATOR ─────────────────────────
  function initPageIndicator() {
    const dots = $$('.page-indicator__dot');
    const sections = [];
    dots.forEach(dot => {
      const id = dot.dataset.section;
      const el = document.getElementById(id);
      if (el) sections.push({ el, dot });
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          dots.forEach(d => d.classList.remove('active'));
          const match = sections.find(s => s.el === entry.target);
          if (match) match.dot.classList.add('active');
        }
      });
    }, { threshold: 0.4 });

    sections.forEach(s => observer.observe(s.el));

    // Click to scroll
    dots.forEach(dot => {
      dot.addEventListener('click', () => {
        const el = document.getElementById(dot.dataset.section);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // ─── LIGHTBOX ───────────────────────────────
  function openLightbox(index) {
    lightboxIdx = index;
    updateLightboxImage();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  function updateLightboxImage() {
    if (!allImages[lightboxIdx]) return;
    lightboxImg.src = allImages[lightboxIdx].url;
    lightboxCounter.textContent = `${lightboxIdx + 1} / ${allImages.length}`;
  }

  function lightboxNav(dir) {
    lightboxIdx = (lightboxIdx + dir + allImages.length) % allImages.length;
    updateLightboxImage();
  }

  // Lightbox event listeners
  $('#lightboxClose').addEventListener('click', closeLightbox);
  $('#lightboxPrev').addEventListener('click', () => lightboxNav(-1));
  $('#lightboxNext').addEventListener('click', () => lightboxNav(1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lightboxNav(-1);
    if (e.key === 'ArrowRight') lightboxNav(1);
  });

  // ─── SCROLL REVEAL OBSERVER ─────────────────
  function observeRevealElements() {
    const reveals = $$('.reveal, .reveal-left, .reveal-right, .reveal-scale');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach((el) => {
      if (!el.classList.contains('visible')) {
        observer.observe(el);
      }
    });
  }

  // ─── MANUAL IMAGE IDS (FALLBACK) ────────────
  // If auto-fetch from Google Drive doesn't work (due to CORS),
  // paste your image file IDs here and they'll load directly.
  // To get a file ID: open the image in Google Drive, the ID is in the URL:
  //   https://drive.google.com/file/d/THIS_IS_THE_ID/view
  const MANUAL_IMAGE_IDS = [
    '1asUBDaxmi66Kz79au7av5IurZxNwHRh4',
    '1ozP5aqlmiGH-1rVrgfvu9tgKCmYKr0hY',
    '1Gy7bjBqVpOJwemHfXaYt-RBziS-6Qtnx',
    '1P99TBSOcwTCjgGBKY9qycjiWF0AGHsEa',
    '1C4Xn5MOkI2ljdmq45R98O4d-L1Szjzmd',
    '10Ri7ARfCik_APnPBmabFXfdc2B7VhJzl',
    '1jPQeOaAvSfARmxE6eBga_-u64ewUHM7b',
    '101whLv4vf2HU5D6YLD7uTVooy_Cu9E6C',
    '1uMu_rvxFpjuzzgJL219di69FL5IFrkzd',
    '1TFIP0HDkQA1bwndZ7QZR-rDm9Yr2kQZ6',
    '10sGh2tToXmLDhpeAs4e6j1lYxOKentyf',
    '1WfScerIKfdzq28pNdy4SJv6w21zJ4H5q',
    '1K1va-vwmsYfyeVFZnfyyPKP8QriR-14y',
    '1jcriJ2ylS134E1XDK3a_INUxB8FGePIQ',
    '1gwFSgf5k7OVmT4y_b1TdSxiX_dpSLJph',
    '1vPjaQZ01Z18gqXMIcjbN1Vy4n5vcWp9K',
    '1pE50I9FhZpq6AwFap9svjZG3o88igi5w',
    '1ocQgFrrOIXppW-ZN0brZVFLNmgLHRfdn',
    '1lTg9sK97rPMYi2IeKqSQ4DRdBE10Sy8b',
    '1S1aaeEpQK4Cws9Tw3HE1l6-YawmAg78J',
    '1HU1edoOS0c9RpLRx3TWHpv-e1x5SojYE',
    '1sroj_n65CL_r5-lRQkl98-RgUkCiWAuQ',
    '1yBlIcxTJHH9Xdw0reae19dZTTpNHRT6L',
    '1LT0oXmx0Ysst3yxqwppS7O0z9JCparzY',
    '1wgwxUXTzAAVglB3oC16plYIwrIMrSoSx',
    '1MhU0PYQzxa55tRiW28YwSVzV96PzLMo5',
    '1aQwbTydGjUHsiGi79gGnlBpM6pB8rxH4',
    '1tHsoly9ydzG_XUHfPKnFLfgBJRYaPli9',
    '1fc-ywPOccoHrSM3SP0q86pt1wyrXDsvr',
    '1k0ry15hDFeW0VS4DcccFIHg5co-AAudo',
    '1DRQQn_qa642ey7qGzGWkja8Xf9nKJFrR',
    '1RJvAI0z5gDOALhuUFxc99AVxLSvsiUCG',
    '1rXJewIlD8oX3D5sbMqW9KawCmb29evir',
    '1lyIHOKEIONyOsb9RkoqB2Re2mMKg8CgB',
    '1jGdR-BF-0x0i7lCM_zZHjEZmWbCt1VoO',
    '1-Jkn287DTvYYunMaKAnyUFxopx_Fvjei',
    '1AfiF4lUADIxv0tjqbMOY3CiHPSCTPxo6',
    '1likge3H-Ut7nfxBZJSq0A1WjAwjCrZhp',
    '1nwBzjMT3lx3iUdHgXwJGZ-qXNqzeV_BQ',
    '1fD3REn1l3nW6sLrLJcMO7_5IZYPKykez',
    '1uwsjcBxd0O__wu9PEnlufDKWRUj4Nqgu',
    '167e8AmGRRaqXEyJ1E0i2bCngXaDOYKg8',
    '1H4unU7YQqcuRuFtyHn_TOdUTIDLnrWZk',
    '1a_2bzXwXhEID2qv1wTQcXXY91bvJctU0',
    '105pLB7X2E8gqGd9I0BsCVzTZPzKfl9-u',
    '1HGULK2W8-ZFqFb2H4VNdFBCMbZcHKsQv',
    '1E3SbiRvIaO5HW0_vX_9DvrAsIFR_m4xK',
    '1L8Zskp2ng0EyW0BzUXTIKRbhfXDUd9Y9',
    '1M7Az0TA_kBx7kyEERUlW0JbxiM-AEfJ8',
    '1RoWBh2jmf3IE4KFuQZykk0vRGY-CLQEY',
    '16N5Er-LzEHYFOT_EKRaVt03JJO2UTH6v',
    '1koTWHlkAOU39e9wvzkkKCjsZRiwsAaXu',
    '12e9m5ljg5BkPodC34vyWLO6K1vcS-ozS',
    '1-fpQn58lgsWmsi3gnncbDFpzZlMnqCNd',
    '1z15zw_NEQ5jA_0936bdmemm5HHXqXpO2',
    '1inakQor3BAIiNhDSltX447dWLIR71gMF',
    '1uW0Asw4nP-FRbc6cEkh_HX9NPZkBKI2S',
    '1km-zpxyCQDHSYb9ZuTek6Jnm6hKGgC1F',
    '1kyB0UPDOZ2-fHui1rrx7xJ7hrdHAbUFq',
    '19mO0sHRg42UHP_GueGL12rblMlGh7DXc',
    '1Mn1K-AbJ7DwXJ_F0Cy1L3n9CkExwQETL',
    '13L24OWE9u2GTOfJbdzsWOk9_526mnlTu',
    '1sjkKhTtT9SFXT_Z98yXxlguZSZiksJeD',
    '1yvjBCG2GHX8EPu7IKhPVPsEMGcZbw3ER',
    '1sE3hCYO60zjpm0ixYxHyX_DkuyXpo831',
    '1RvXtsRnRP8V70MGz-J0obdQrIOpbxg7m',
    '1O_guvxoD0wXwsUPpzE40zV4OALyUvT-m',
    '1rl3WzK0z8GBwwu1nx5UuJfb4wHqmvoL_',
    '1giDPlF9wHGpes0Ncl5M43Y5CEJ5g8QVx',
    '1oBHmW8myrRdxVR1uxoF64lqzN8kcil39',
    '1P9w3-ruV_fTb8oL8d-cnzPB4V6Z6vnnd',
    '1Q_EpQYWpRwgf7HiETy0Tpz2GA7KTyPPM',
    '1bZRqcGFI9WYBY1gK9HGcZs0cenq22lYD',
    '1mCkgmFsWAQp-De8O8iuRSpZ3SBdW6vsF',
    '181HeoLl_tng38LRQ-15fEDeOh7x2buZw',
    '1QVik6g8RBFYCbvKZk3l0KGioVy26AYmX',
    '1o9tXo_cYWWXVNK3x_90l8bHgjwwcU12O',
    '1wDDJXiDvhIxU7n0T0_uz1SFjvHmHCI5K',
    '1pDu6Orv_oRtRIqMqkScsA2GIp81sxkvF',
    '18GHaMWqAWXaq4fhW5uoLm9GRzm3YEjtf',
    '1NqHV6U8pod5O_82zo9UzIxq-YFePRG77',
    '1ZQiGR4TceCs6nuIAEI86_cFk2lhUWhL_',
    '1dqdHpVLWBboRCZ18nyzT71JolT4w6H9B',
    '1eets1UqhUkmK-tgk0qU1-N0n1Ho36nhX',
    '1orw4M-12iOFzHn9Bv9LCfL61jfLFuI2I',
    '1HdAeVKk0M7Ct9nodBlqU-d56gafNCBbr',
    '1WYlwFqZuQotN3fD9SlYH6aExLbHj8ov9',
    '1gMdK7Mcdm15vZ_fgGeQUeQOOhR2Ve8JY',
    '1MOcSVRFzVLA8APduHEB0rMZX6qboVLMe',
    '1dDDM1PnmAfhMkqkD8o_3ZPmzmA1KSpbU',
    '1N6AL5X5fm6lXMlQ_0xLTI_R_e8MddKvm',
    '1uiBxAslQx16NcLBShzECoT13E9YGEX9g',
    '1jv4AqjYGbiZEdqkuRvNVgSHu2ZYCeeKQ',
    '1gIn2jmopyn-r5wYewvisgeTmtmVwq5Ho',
    '1g29iUxjsVbc3ePEV5lTYVLTvxkr67ee9',
    '18pVo-TD0VI0wheohcsAj0HQz43dgAZjB',
    '1nmBYma0f7Ny8H9MzXj4jnX57rPi-yezO',
    '1hPEO07P-GiXfGB3YuZBiQH3Lk9Y4Nv4b',
    '17NAwYqnJS7kifd1VT9OkqL76aqJhYrV8',
    '1JQh7I5ruuwH5V8YHBySlFyy1tgzQE9dH',
    '13XFNw21EZJgIni3a4CVQde-VnYKAW5MY',
    '1746Iidn3ayhcMkG24s0KoeFdPNXgPb3q',
    '1IQfjDjppN_ec1-smGlilbiCWOX2EeF-f',
    '1AMPsOMZzMOiUaxwvsZrdatRX8Q8qVRNZ',
    '1ZsCv1qU_aHvBsS02vvHtGC2NZYkPi24p',
    '1oDcWzZRXDGahknM_eu3Mo5s9DewBaVur',
    '1wHSBURbcSXin7x1m-qb-jPPCRnFpHMtd',
    '1I5-76YSypZi5D-JMYlpH6YpwrY-iYqGy',
    '1eobWgxk1OHOzskmI7v00__FQFd-dG89y',
    '10-F7hEvhwxAldOTwe6_Bzr3H-zZbRFI3',
    '1dg91Qriu3VxKpDYWpnQOGs5gXHAuAqCo',
    '1Mq8M-eanDXJXNa1ad6_bQBgc34iPlKpz',
    '1QTA50EaLFJQ3gWwPWB66IZJ3TpCGyT5E',
    '1nOWxAvRirj2lGu4aAUW-yo0T2tjYl6Qu',
    '1jtP06Qz-R8wIb_1ayUr7HRRsjgyFFltz',
    '1m0--gvmSBPuWG6S1ZNXLw6jHD4VFViAM',
    '1EcyUfndCOmT6lzkACjqSWYdWH6eoqwd2',
    '17fSq2HcJeDlXf5EY7gjzMJj_u2OCO4Fi',
    '1iAId5crK2onU2OvE0zCccTynbM2tSOXf',
    '1ISHHzs1kBlfWeMR--hhvmp7fclEYiKnU',
    '1NcbrImwyn3V1WMKA_pTFTUQQ0SETH85h',
    '1ISNM2eve_HkCobLMMUyx8dK6Qjq5abuC',
    '1oIbMcBgdKQFRkChkeSDVPzb4XE9UjVji',
    '1hVZbTlvhdN-Obklx62ltYbXTpbbhLBvw',
    '176cav44x3fw_rm_cqe5uH-p6cNQeluaJ',
    '1Jry65RcTeI3GfKW79AUpBig8lfpBkk3Q',
    '1x_IZSZrh_K8U6oeAlC7jnbll0cMytI3n',
    '1oo1nhOlL3mOqcjub82C2Dh0C80UoKxQ2',
    '1HIGTJBPW1OHdu4Yc5pawTLeaB-sRWrHn',
    '1ZqX5hkOGULjlS-lEUrwz6Vy6jqpvqEbr',
    '1w0TQ0jDYsVdm31JEBcrJIGOKKZgKPUZI',
    '1A5nuK2qG7mc6BUo_ezsj-IX-DuLFFSsj',
    '1ozRrTkpjDTTqJAhTQ-f8MhwPTLCwOaKO',
    '19APBUwbTU-QBoLnq7QzWYrktVgIyMzCn',
    '1s31APmUDAGnEDM3adre4S0TACvhcDRP-',
    '1WvFAwatc4qoM0gdkRojW4mBelY84oC-K',
    '1TVgaAvhgaNbQ__c7ydrqlbY7O15nkG33',
    '1XwYuSYtJNk6mbC5LkbYpAUdtZ8u_b5Wu',
    '1LybDuN4Tk1uY7kMW81C_qu8pVxkf_ION',
    '1Vps9hmkBXOG7zKUPe3QRQysRAd203T61',
    '1WhTbBLCXzo-pN7JhhokjExJoEzU-Q-ey',
    '1maaBqR4U_YvY4xlEGXl6p1crSExJScFY',
    '15sPuQy1YUfgYP4BdBWocWEOVeIIgjP_O',
    '1mlOrvqdH-lu1FvXZ-Rdz6rjn4z5EoAk8',
    '1uRnn4_m57yBToNbgbxh7dJhEiEU1PItJ',
    '14CXYMjcyYq0cq6sjEj6IVMzRFk61TKbV',
    '1myrKBDzPj9Vo1C1vmSN_aoMjWxcNg1dO',
    '1BYhpc7DOc2P4TMwsoJmECbE8nwlxcGFK',
    '1JfNmfINIU5tQoF0OqMdm2Lgxd0AUpYaO',
    '1nRFhL9CI2psbeZastyHbjCQfJcsh-JuG',
    '1H1-108L68PdfeEimze-VF1YfaKLa1inX',
    '1jgxdQXJYLB6P9r6n6L8Rvu4nH4m8J7YK',
    '1GpQnX4RjDS0UqJrBs_UgKjSdfTs22E_j',
    '1ieAoPR5CmKrg7sJi15vQN1AmbGRj0BiH',
    '1fwtoTnR4FiwOv9G65hPGnnV_f-J-dWb6',
    '1-EWKj0QuMaXRbgogFXEhcK3jQHcDhQdQ',
    '127ad_Wz9jGMpCqerZmxe5X1C4q4nt9_W',
    '1s0dXM2V9WGMCHk1Zizqne3cb4vJ-6cLi',
    '19S391Yx1SnAR6V_LhR2N1Dzx9XHT9azt',
    '1yL3t_4Hvi2IVjmXhyx8UjBKmhqvoe_wm',
    '16CGLamIyYK5YBRlFdq7ngt4R5JKGpXjI',
    '1qq15CLw9UuI6rH79LP7hk5x5JojMXeLw',
    '1QsyxdbdiB9k0bxOHYPwqDaKYuPVhWwFs',
    '1I5ndb5fAKlBJuCfCIF7dG8yMPA8zZPZM',
    '1frAHZHJhoAzFrzQbOda1KdrSsAaJYSAe',
    '19Ucw3ZYtdbk61N36nlzyTXm-ed56_0gA',
    '1PCYjZlpau2fWl9RyBu6Oy4IkzgjyoAMx',
    '1atQFbpidruIgupf2MwecmPxppFeh9FGZ',
    '1YO8NSDWnu85IvLVfPZEAuRjVWNSNq0r9',
    '17a9OKNOImHUdTvb93JWl5bb5WuC9nS58',
    '1emih2pfywAD4c1FOuERAkGrBuV87L8Ag',
    '12JEGSAyq2gajQdwT9ojNmgY47BQqtvhB',
    '1iKBdpN7nxKjG7AUeBZp4pVVXA5QVthS6',
    '1DA-kKTWoaqq-GB-0RESdcgV9fTDf21de',
    '1pT6vn8r0RfBL95Va1wmrt_IU9Rh4gNqk',
    '1S-Gyh79F6HZbQTHP8j8Uo2kevfYIOYhC',
    '1VlOrlOai4fCtG1ej8X3PQQXBg8VE6WA0',
    '1c54t8Uwj1732LPEbTBtalkn1DEmRtW-Z',
    '1JYD1rIBldClNpnKJg26RaY50klpnbYI6',
    '1dMJa3DbvBFif-IqxS4uRXMvIJXa--Kl6',
    '13i7xUl3JOcUxGTzitdMehUp6p12khMj0',
    '1_YtFC7Fzh3z7nnkGkgJ7Pg2Qv5PD3nwG',
    '1BEjUnGIj2uKBZUHNyE6_13NKNYLu0M2e',
    '1UzOonurTIGcC5EVnMUx5-ThBt2B_JYWN',
    '1EmjzPZj__WKWQ_BZG53EOe9H4cb-rYLA',
    '1aztX5O6cfNSHubOOvBNT1jVj4VweZsu2',
    '1ewhznJmPKxgL5exzRjJzsDBqyq7ZQit_',
    '1Ql5335plLkqGqSTaV_Ej4nwdPkyVBFz4',
    '1hiIWELwl1Uk1IeIW7aKW1ajV7Oi82wDn',
    '1VS5KhmZLwaxUaFDYGSkZbzdgyXKC-Du1',
    '11pccJflkRB_v3J_b5fzwkLRdXj2Tcwtb',
    '1LLp_16lqINvyMvM4ZtaiznuopS197COT',
    '1X2mVeO-v9tJMzEE7FiQiskqL9w7MlM_9',
    '1cErkxPBxMkri1nNDhlm4ejzT9ZU1gctk',
    '1-V0TaLL6jAMJGLfzoSd9sxDBJM1CY2O2',
    '1v7Qd7rqJ9zo9u9gbl887EQk0_iALU6QB',
    '1ZU9z4xeXRY1okZh1B-bVUTvrye5Zhhl-',
    '14G83NJ7q5i0iGN8AQsrQlvHoyYt8tU6B',
    '14LDc2clqqZOMosl1CJf0C2ZjukT1UEv6',
    '1n4yfG-b2ZIw0rXCxivAozxQeAR8Ydvxi',
    '1XoWDmFSvdLaL2m6_cyXZG2O7K8fr3iDK',
    '1Fwz7S4qevSd1XCeEYYOQd2I7YZhPsqYX',
    '1B4-a4eoF8RWzVdrSgDf1cc486HOiMy6Y',
    '1xvNRmvQNJpC1Wx9BYGxDc1q_ulkZ7F7d',
    '11iW6YkMajrD1ifpliPpOlcNZvBEzK0XM',
    '1kjcWqzkU25GVG_X1sSxgHRn-xZ4Ky7or',
    '1sQFcFH8RqbdC4CI1buSEyhLnMhnjFksD',
    '18cshveyOjQARHM9dr-45Z7JQOq-LCvdX',
    '1inOvMxibpBrAB3qWfM8oltBd1xoH5AT_',
    '1JCie4EgFvL-EnmyiOvnXt73lut-V9MHv',
    '1juaT0KeZRXKzs_XGPjP4E70H0L4ZAvL6',
    '1dywFuMBGbmxWLsF16RlJfz40-9ajSti0',
    '1dCxzqS-EwvjZhihwAX59SspLnC94UV66',
    '1kO-y1u8Qr0Z7Rxk26T0NJXShjY0AZum1',
    '1ffxYYj1UJ5tlDQoobVboi2sFUumePRp_',
    '14VHM_bFtGLj8Scg64DE6zN4saHvh-L1x',
    '1LoAWXbC5TpldUY3FRyqQefpFVCEastT3',
    '1YAKyl0lu-BF8WOE5iQtNsMEwRL8Yt5hr',
    '1mUeacLu5rW6qABLYKoje2s4HCDHSWA4S',
    '1uX-B6pPotKNwERgYyWMfGWDrRWF4L5i2',
    '1WmSoxTnD0HDq4OsCR7fhei6LjQwqDIYk',
    '1Flol-JfMIGi5P61G_jAT1ZeofE5WAUn4',
    '15CFNFStZRKu2FfJla6hs07tTlX21VNaC',
    '1DBs38Ow5nNjwfeIe1fpTeJ8nE9Zs9IOF',
    '1vk-Jk2_ybergP1resyb8N_OFYtjAqHIX',
    '13AiYdTdxVYjZCF_3g5YqZ8MqbHyaAZtD',
    '1jzTr9Dx7jz6mjJOZw-xPHcrPB9Sfvdyj',
    '1OFMAHbj14qqDF7oeXogwCHx_EYLI6x4M',
    '1PTtLUl4DGpJQmj6TUPBzGXl8psRNxfoQ',
    '18b1lKvkCvqtitpDBu2puRu6pAZfCIWtW',
    '10jhyPfRhECp0sgA8m1EynrEP8nLwUieu',
    '18B-x_g-aLUhbiRXII6_nMMf-uOkbtfVZ',
    '1jAL6oFswZ21KA9QPGwbE3ylEbwXxrmLY',
    '1EWq_FHKquO0FiRGyDqRhXnX1XCHIsjWB',
    '1jiozMXPby8aiSZOQh4bp36t8f-uC8_Yv',
    '1MSEWZ0Q7juROZXaRxlItEcYeLEi5LAGy',
    '1BxYma-92xcg_TMKZ_lar6ik09f6Kig4l',
    '1mYw8o8i0kpgX2rF2_tUfiVrmhoiEujVU',
    '1_PokAqaKeK1yKePg3zSOi5Z2OZhhD8Xj',
    '1SzAdnBz-ce3kvzuEXKiKx9Mri2vWxrXu',
    '1VEqncytYHKAhrem9TL9IyKkYHRs6LpyZ',
    '1tnROZlN1vDeu0M76YkOFe8fhCdd6aAiO',
    '1G2mJ5JuZCMc8bhFuTfreJRNicLe4taHK',
    '1Xbzy0KFcjSGVeZnD9K1CjS1GiIfQDpzO',
    '1x0jyOuBsoLrzGxvYyP2p5inDYeQi47ng',
    '1pVddYo52scuZruOoR90jiXLYgZW_eaYz',
    '1-8L9S5UwB9AM-VGidOHTAK8rVVCAJEqe',
    '1fC1G7HEiYajmrMWizh6aeIq63gY8n1nK',
    '1OPj5954QWbyCZuaXBFikcvsa4nKHTyc5',
    '1QP_UhsIZasRbFYsPrFNE2oR2zuW-2hAY',
    '1aJopIFP1zIIcpsFd2hI8RFGmciPdm7yN',
    '1-icdtXxbQPuSR_WkB3q8l9Mpig3LxAUF',
    '13pLOPEWXqX8Fy4KOemBJtQwbHpmhO4ze',
    '14fL8tJ1WAEuJE-DWOaVp_0eaoEJ5Me--',
    '1abKjKMs7rHhd2Mlfw1mER2FYnIibvDD-',
    '1fJK9tFa8lpprYEtdX5TdHfiknAConqq5',
    '1galMO5Y3UZg6ZmTiu9Nvy7bzXjR58LMr',
    '1qtSs9YvxZWGZGofuLjUvTC1KU2EBk_9m',
    '1acLA7tNlDatC38WSddxPKPeK6fhsB5-J',
    '1mIbMZSxfSTfVHxRrknvAxw8VTXkMumNM',
    '1uTHIHCHe31BV3HTWQ0gumV0-VyS-mJjg',
    '1jrcnXwyqnOlCnMZYOgX3V0p4G_u2LuTn',
    '1liqPP524lmA-h66OmskJJNeBxcqWiFiZ',
    '1LltM1KeiF-lP7N_bjBSmUshZV2s-c7zN',
    '1A-9mCqratY8OiStDj_bs2eHsE1rQnOPt',
    '1polzljX8quNGBwYARIJMhYxGRl3FvcjF',
    '1Qw06VacYJ9XeOIF_PN1mefcGj7xKwap7',
    '1OmeMVIOdlYTOyIKrkljP4Ewwz495HXq9',
    '1bmnm0lkJj7P-7GSQ5P2tJrkqprQLD4YR',
    '17k5rxVSakdED5gqf5treE6tAOO_vElvp',
    '15W2a8wA-iplcyeqxcAi9uic2g_6Gul5X',
    '1yCKqhAJseOHMKFs10YKeblC5FPBCUq9B',
    '1zMOpV8OsxBJBvM3M9MuVH_dHMOev_QGs',
    '1PT_Kkrph1Jg6WQ2LyaMe-aLfe27xIxNQ',
    '1mLJyZ_22KN-ZbdGqIilRmcHvcfpEpDue',
    '1vedrOBrpp6oSvsS2aBX6rkFKWb8ZJ3UK',
    '1Wmb5gWExAbw9kBK94CzaTN0KtuwPTGts',
    '1B1DSctbbLJzObOCwKM7vzs809SaMBEBM',
    '1Jwr2YYXJ8obdLqjJq_i4e5BEFSUHvBwg',
    '1H9DLnx5aWZPNc7CcbumttyDs-PI7K1Bh',
    '15Ub1NXd7XQ2WQ0MnBw_G3j9zYeK1HXd7',
    '1OO8GG7lAOSIIg0JqTh5Ot6lLjafj-qLX',
    '18qecG_0tNXJh7xu77mh0aAwWWxRhm9vP',
    '1my1bv2WjEKFS4-eE-BL8m6CD92bnys24',
    '1iaqO6U6DciMFxgN3CpkdN1C9zUqxHehe',
    '1lJrrBj9YK-UbCcd2yDSuyVkMw-meTs11',
    '1lF7a4BZNTBkEXlwxmGGb5AX6zV1r4LaW',
    '1ITWmRd_aWDhB_whQYJf9psjpW92Bk4yk',
    '17pobfGvMD4W1LUZOwZpDMpB1acrl0gZG',
    '1o4falf3mOjbXQ4RL75uXebS4CTJXl4Zl',
    '15hbS6GazsxdtHcfqZ8q2X1HED4VR2gN7',
    '1zbN1tc1yyzLeoUumOKBV4Um_uZMmtADR',
    '15bgTGweAL_i5-7Bbjwmd2UifyqQLN2iW',
    '1740wtLGhhBYszfQuLQwtrc0XhC0lmml6',
    '134RFgvL89V5fxs3tE8--5X4k2SNN5Q0z',
    '1T4ZFx7jwcA2V_5BsAP-uHxuuhPSLCFAz',
    '1Thyqw5FGuf7c4R182M3_X13H5UtG_0de',
    '13VXBN7SVICauI2nbJU0Bq-v3rxBOU0Ns',
    '1z6SfReMjxqh-tWPGu57M5OnF8SByR1y4',
    '1-7MeKZe5KrCkhOVF-ndHAPFGxx75-zN6',
    '1R73UoCiVxASJ6sCXck6o1Px_LT_2kJAQ',
    '119o8a-SK0GHHfKc_Y-sjU6G12--ybWGr',
    '1ymvLSw-7l7QZ1_YaBqLV3U65c_ra5Ana',
    '1WsWvi_YnFU2lGlZacKLrKQIIV4kfFFJe',
    '14-mEyPVtJzAge918sHRGmvpIRxVHOWRc',
    '102XKifK8BHKSGZqTrw8cRdRuXrkr_I_g',
    '1aeONW6TXr4mSCPTiBI7V5t4gCxEvL038',
    '1y5kNVK9NZeBbYvrr_s75yMbk7FpacrU4',
    '1g-fikxvK3MC-DE-592DG-M_W_UdrSEZQ',
    '1ePsntcnB3e38P16p_OxPJVMHRpc-uOOd',
    '1PXovs2pf_DDKV8-kujD9lsmB56nvGQ5Y',
    '1qtM99u8IBkx317mqafOOrrcy3czyTEKZ',
    '1umoJxIsN0T_m0NggutjTGeL_phRArMKf',
    '14hgdW58UQ00cfNIiZpCZxk3hYlACdYpJ',
    '1c702pO183Ncxmay84ILuP5ueBU-o9kWh',
    '1wrxB_Fjv_KRHSiz2CA2ypCyvlResFAVr',
    '1PM3vi1OTpOMvT6TlyGKnYUEcV3FFBjIP',
    '19MNfxBBfZzthVp7pWLTifsl0fppIyRNv',
    '1h71x30Wv3e3ipsJIgO4eIWr8_MUSIRKD',
    '1iIp8io_BLg7sTGkV7m3-R20t4qPRN2kc',
    '1E2pAIItoN4z3NrVXMEWuLhVEpPZ1XpER',
    '1xxcNVp_yU474ibqxXziTcrJ4nQp5e71F',
    '10EovOpK5BOHjYHgWHM3ChbRLMipnevvR',
    '1-O8jjVG6_4TL1rhIKr6QG1UXu26OxiaE',
    '18eXq4Ujl6n1_TWrW2v-3djAzXeDy-9iN',
    '1ypaq-MvSfreX2rAL5W3W5CSCQglrU7gN',
    '1ytHOk8KQ09GYM370NQafb7UpPWUXK615',
    '1H9ni1RPHN69KCUZXZpXgbE8I-oj5G2em',
    '1M-j_dEGlfaYQtWyu-2Y0r7-v2uEXNFjw',
    '11HoO1bbe7Q1KGnILSzCsWiILZqzmeDXj',
    '1qXTmqzAEPDprO0mi65fryUzdBeqnzBbw',
    '1wJu57Ol_OtdbFfO1IxTH0Iiqi9GjcLYC',
    '1UnUDn1eCws2sI94DKC7npkVtLlsX9_6w',
    '158W3mu93PI2mpPovcUu2M8qaitUjdegl',
    '1p8pNZV5ccFNHNHYJKrq4_Cuiyi3EMT4k',
    '1yHXrFPa-DmMeDuxOQi4zq09Gmh3iJmkT',
    '16n6hoHFD9bmkK530jiS_jFOpj0doFk2O',
    '1t2EVoi8RcVm71tRwfNkOYyWgsy8l8DkD',
    '1nlvGR-RBZu6UXTBNzmqp_zcuJXKRKE9n',
    '1FBWhtDmRnqyji1J3KD8EBoTafi6e2gGe',
    '1uw_LOL9nW_rTvzuBrvPekKxitSI6JQU0',
    '1tq0XEDJSHAmT8lF67-ZsM5yka-3y5Ii3',
    '10IOiSp4niPm8C_IHk7G02bZ0dvB1hroc',
    '1gS-gqpBYI97y9oh5RXcf5dHeDZtumTa_',
    '1yoCLHkV62vi_vp3bs-jvPiFk_R_VYs0k',
    '1SvirXvsdjyZ9Q_Qqoh2QYw3dwIKBwBuu',
    '1JC15deFjufIH0CRrW7VJEcSqolopOFoD',
    '1QzCVYDJp6kPoKbVTPPEjew13mLWR37ZA',
    '1MfxXpH9cBgHQy0Et1R1e8G1Ye6g_cDZx',
    '1cNtE4od8opHg5wMCfxcJ2YmYN37szL4A',
    '1ZQkRHxoXgBrMJS-BxeYE6KZIwyoI9VrJ',
    '1B_WCPXCtFJSy1vYkGI9E2h4fjrmzwdVr',
    '1NQu0XeZmr9e4JXAiNqbDmq8b98NqkDvY',
    '1ufYW7zvUgglHeZ3ISCuVFazA3KhaPe5E',
    '1hnKdpdp_4FV-x00gqkqLcq05hoyuv1cu',
    '1X3-1XE2vf-k1N7fsfElvZjO01hHco8Fd',
    '1VjTY2c1FNEErFTRdiQYigbSEVPAI3oiy',
    '1fGM-xkwJDi9BZfxbaxNABSERr-DJlWRg',
    '1_8WyATl8sOF0hvYbyMfCoa0sJUzvj-pG',
    '1_SgOwHyCOAOgR1BbODsVzp8H9I-P5kbN',
    '1BGv15A11fnCwbArbrV6Riak35sWPWqGi',
    '1v1uswybaRltbaoKqWSzYJEA7NZos-9Q5',
    '1zBDIDMC_96Xqfod-tVPwZ4bJcoY8UvBj',
    '1Bm88lpZjw3Rke58GX5dHoGIECHTujaCr',
    '1qiET0L-QY7m1PUhhBUby1Lz4UlChcnz9',
    '1CS2Vio0f11TqQfILN7Wn2M3i0W9Ym0nb',
    '1So1A4n8H80FGARDytt_cOqA2CaoTlXpW',
    '1lPv0dWsTYyhyXm-tyzbj5ok-MqmlKnSm',
    '1TAeWCL_mWoTpMwi4siLVsm0H5PCjP5hG',
    '15p_uN6FVm3V3--8Uvql33ihRcKdJB7on',
    '10gGPzwNUmzU5Ti-qacgLN9H-tA3UCYRn',
    '1QtJaseiM2OxI6oQDEJI9i1jY8hjq1XRj',
    '1baKW6pPupD8ABkM1HT5EnDwob6IR_Qdp',
    '1yYdT4O24CZ7sX0bjLHMNOEUmMot4b3co',
    '1UimLaz9AyCzMBRRYb3pRPpTmEoO_86Mh',
    '164Aed1Z9YyKK8npDMJrOb_gTfZ2UH_zc',
    '1zn_pPSI_h_qZK9cJwKMJNt_pRo98GvzA',
    '1toJZt61jvMJvB6v0LHsKhLYHe4IsXK17',
  ];

  // ─── INIT ───────────────────────────────────
  async function init() {
    // Try to fetch images from Google Drive
    let images = [];

    if (MANUAL_IMAGE_IDS.length > 0) {
      // Use manually provided IDs
      images = MANUAL_IMAGE_IDS.map((id, i) => ({
        id,
        name: `Photo ${i + 1}`,
        url: gdriveImgUrl(id, 1920),
        thumbUrl: gdriveImgUrl(id, 800),
      }));
    } else {
      // Try auto-fetch
      images = await fetchDriveFiles();
    }

    allImages = images;

    // Init cover
    initCover();

    // Render gallery (all images)
    renderGallery(images);

    // Init scroll animations
    observeRevealElements();

    // Init page indicator
    initPageIndicator();

    // Hide loader
    setTimeout(() => {
      loader.classList.add('hidden');
    }, 800);

    // ─── PAGE TURN EFFECT ────────────────────────
    initPageTurn();
  }

  // 3D Page Turn on Scroll
  function initPageTurn() {
    const pages = $$('.mag-page, .cover');

    // Inject page-shadow and page-edge-bottom into each page
    pages.forEach(page => {
      if (!page.querySelector('.page-shadow')) {
        const shadow = document.createElement('div');
        shadow.className = 'page-shadow';
        page.appendChild(shadow);
      }
      if (!page.querySelector('.page-edge-bottom')) {
        const edge = document.createElement('div');
        edge.className = 'page-edge-bottom';
        page.appendChild(edge);
      }
    });

    let ticking = false;

    function updatePageTurn() {
      const vh = window.innerHeight;
      const scrollY = window.pageYOffset;

      pages.forEach(page => {
        const rect = page.getBoundingClientRect();
        const pageTop = rect.top;
        const pageHeight = rect.height;

        // How far the page has scrolled past the top (0 = at top, 1 = fully scrolled off)
        const progress = Math.max(0, Math.min(1, -pageTop / pageHeight));
        // How far the page is below the viewport (1 = below, 0 = at viewport top)
        const enterProgress = Math.max(0, Math.min(1, pageTop / vh));

        const shadow = page.querySelector('.page-shadow');

        if (progress > 0 && progress < 1) {
          // Page is being scrolled off — apply page turn
          const rotateX = progress * 6; // max 6 degrees
          const scale = 1 - progress * 0.04;
          const opacity = 1 - progress * 0.5;

          page.style.transform = `perspective(1800px) rotateX(${rotateX}deg) scale(${scale})`;
          page.style.transformOrigin = 'center top';
          page.style.opacity = opacity;
          page.classList.add('turning');

          if (shadow) shadow.style.opacity = progress * 0.8;

          // Cover parallax integrated
          if (page.classList.contains('cover') && heroBgImg) {
            heroBgImg.style.transform = `scale(${1.08 - scrollY * 0.00005}) translateY(${scrollY * 0.25}px)`;
          }
        } else if (enterProgress > 0 && enterProgress < 1) {
          // Page is entering from below — subtle lift
          const liftY = enterProgress * 20;
          const liftScale = 0.98 + (1 - enterProgress) * 0.02;

          page.style.transform = `perspective(1800px) translateY(${liftY}px) scale(${liftScale})`;
          page.style.transformOrigin = 'center bottom';
          page.style.opacity = 1 - enterProgress * 0.15;
          page.classList.remove('turning');

          if (shadow) shadow.style.opacity = 0;
        } else {
          // Reset
          page.style.transform = '';
          page.style.transformOrigin = '';
          page.style.opacity = '';
          page.classList.remove('turning');

          if (shadow) shadow.style.opacity = 0;
        }
      });

      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(updatePageTurn);
        ticking = true;
      }
    }, { passive: true });

    // Initial call
    updatePageTurn();
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
