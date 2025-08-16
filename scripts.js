// Shortcuts
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);

    // Tabs
    const tabRegistration = $('#tabRegistration');
    const tabAdmin = $('#tabAdmin');
    const registrationSection = $('#registrationSection');
    const adminSection = $('#adminSection');

    function showTab(which) {
      if (which === 'reg') {
        registrationSection.classList.remove('hidden');
        adminSection.classList.add('hidden');
        tabRegistration.classList.add('bg-white/10');
        tabAdmin.classList.remove('bg-white/10');
      } else {
        registrationSection.classList.add('hidden');
        adminSection.classList.remove('hidden');
        tabAdmin.classList.add('bg-white/10');
        tabRegistration.classList.remove('bg-white/10');
        renderList();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    tabRegistration.addEventListener('click', ()=> showTab('reg'));
    tabAdmin.addEventListener('click', ()=> {
      showTab('admin');
    });

    // Gate actions
    $('#confirmAdmin').addEventListener('click', ()=>{
      document.getElementById('tabAdmin')?.classList.remove('hidden');
      $('#gate').classList.add('hidden');
    });
    $('#exitPage').addEventListener('click', ()=>{
      window.location.href = 'about:blank';
    });

    // Registration stepper state
    let currentStep = 1;
    const totalSteps = 4;
    let signatureDataURL = "";
    let photoDataURL = "";
    const prevBtn = $("#prevBtn");
    const nextBtn = $("#nextBtn");
    const submitBtn = $("#submitBtn");
    const stepPills = $$(".step-pill");
    const formCard = $("#formCard");
    const stubArea = $("#stubArea");

    // Form fields
    const fullName = $("#fullName");
    const address = $("#address");
    const contact = $("#contact");
    const email = $("#email");

    // Photo
    const photoInput = $("#photoInput");
    const photoPreview = $("#photoPreview");
    const photoPlaceholder = $("#photoPlaceholder");

    // Signature
    const canvas = $("#signatureCanvas");
    const clearBtn = $("#clearSignature");
    const reviewSignature = $("#reviewSignature");

    // Review
    const reviewDetails = $("#reviewDetails");
    const reviewPhoto = $("#reviewPhoto");
    const reviewPhotoPlaceholder = $("#reviewPhotoPlaceholder");

    // Stub fields
    const stubNumber = $("#stubNumber");
    const stubName = $("#stubName");
    const stubAddress = $("#stubAddress");
    const stubDate = $("#stubDate");

    function updateStepper() {
      $$(".step").forEach(s => s.classList.remove("active"));
      document.querySelector('.step[data-step="' + currentStep + '"]').classList.add("active");

      stepPills.forEach((pill, i) => {
        pill.className = "step-pill flex items-center gap-3 rounded-xl px-4 py-3 border " +
          (i + 1 <= currentStep ? "bg-white/10 border-white/10" : "bg-white/5 border-white/10");
        const circle = pill.querySelector("div.w-8");
        if (circle) {
          circle.className = "w-8 h-8 rounded-full flex items-center justify-center font-bold " +
            (i + 1 <= currentStep ? "bg-indigo-500 text-white" : "bg-white/20 text-white");
        }
      });

      prevBtn.disabled = currentStep === 1;
      nextBtn.classList.toggle("hidden", currentStep === totalSteps);
      submitBtn.classList.toggle("hidden", currentStep !== totalSteps);
    }

    function showError(message) {
      const t = document.createElement("div");
      t.textContent = message;
      t.className = "fixed z-50 bottom-6 left-1/2 -translate-x-1/2 bg-rose-600 text-white px-4 py-2 rounded-xl shadow-xl";
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 1800);
    }

    function validateStep(step) {
      if (step === 1) {
        if (!fullName.value.trim()) { showError("PLEASE ENTER FULL NAME."); return false; }
        if (!address.value.trim()) { showError("PLEASE ENTER ADDRESS."); return false; }
      }
      if (step === 2) {
        if (!photoDataURL) { showError("PLEASE UPLOAD A PHOTO."); return false; }
      }
      if (step === 3) {
        if (!signatureDataURL) { showError("PLEASE ADD SIGNATURE."); return false; }
      }
      return true;
    }

    nextBtn.addEventListener("click", () => {
      if (!validateStep(currentStep)) return;
      currentStep = Math.min(totalSteps, currentStep + 1);
      if (currentStep === 4) refreshReview();
      updateStepper();
    });
    prevBtn.addEventListener("click", () => {
      currentStep = Math.max(1, currentStep - 1);
      updateStepper();
    });

    // Photo preview + simple background check
    photoInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        photoDataURL = ev.target.result;
        photoPreview.src = photoDataURL;
        photoPreview.classList.remove("hidden");
        photoPlaceholder.classList.add("hidden");

        reviewPhoto.src = photoDataURL;
        reviewPhoto.classList.remove("hidden");
        reviewPhotoPlaceholder.classList.add("hidden");

        // Quick heuristic: sample border pixels to check for near-white
        checkWhiteBackground(photoDataURL);
      };
      reader.readAsDataURL(file);
    });

    function checkWhiteBackground(dataUrl){
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const ctx = c.getContext('2d');
        const w = c.width = img.width;
        const h = c.height = img.height;
        ctx.drawImage(img,0,0);
        const sample = (x,y)=>{
          const d = ctx.getImageData(x,y,1,1).data; return {r:d[0],g:d[1],b:d[2]};
        };
        const pts = [
          [2,2], [w-3,2], [2,h-3], [w-3,h-3],
          [Math.floor(w/2),2], [Math.floor(w/2),h-3], [2,Math.floor(h/2)], [w-3,Math.floor(h/2)]
        ];
        let whiteish = 0;
        pts.forEach(([x,y])=>{
          const {r,g,b} = sample(x,y);
          if (r>230 && g>230 && b>230) whiteish++;
        });
        const warn = document.getElementById('bgWarning');
        if (whiteish < Math.ceil(pts.length*0.75)) {
          warn.classList.remove('hidden');
        } else {
          warn.classList.add('hidden');
        }
      };
      img.src = dataUrl;
    }

    // Signature pad
    function sizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      const ctx = canvas.getContext("2d");
      ctx.scale(ratio, ratio);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, rect.width, rect.height);
    }
    let drawing = false;
    let last = { x: 0, y: 0 };
    function pointerPos(evt) {
      const rect = canvas.getBoundingClientRect();
      const x = (evt.touches ? evt.touches[0].clientX : evt.clientX) - rect.left;
      const y = (evt.touches ? evt.touches[0].clientY : evt.clientY) - rect.top;
      return { x, y };
    }
    function start(evt) { drawing = true; last = pointerPos(evt); }
    function move(evt) {
      if (!drawing) return;
      evt.preventDefault();
      const p = pointerPos(evt);
      const ctx = canvas.getContext("2d");
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
      signatureDataURL = canvas.toDataURL("image/png");
      reviewSignature.src = signatureDataURL;
    }
    function end() { drawing = false; }

    window.addEventListener("resize", () => {
      const saved = signatureDataURL;
      sizeCanvas();
      if (saved) {
        const img = new Image();
        img.onload = () => {
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.clientWidth, canvas.clientHeight);
        };
        img.src = saved;
      }
    });

    sizeCanvas();
    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("mouseup", end);
    canvas.addEventListener("mouseleave", end);
    canvas.addEventListener("touchstart", (e)=>{ start(e); }, {passive:false});
    canvas.addEventListener("touchmove", (e)=>{ move(e); }, {passive:false});
    canvas.addEventListener("touchend", end);

    clearBtn.addEventListener("click", () => {
      sizeCanvas();
      signatureDataURL = "";
      reviewSignature.removeAttribute("src");
    });

    function escapeHTML(str) {
      return (str || "").replace(/[&<>"']/g, (m) => ({
        "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
      }[m]));
    }

    function refreshReview() {
      const parts = [
        `<span class="text-slate-300">NAME:</span> ${escapeHTML(fullName.value)}`,
        `<span class="text-slate-300">ADDRESS:</span> ${escapeHTML(address.value)}`,
        contact.value ? `<span class="text-slate-300">CONTACT:</span> ${escapeHTML(contact.value)}` : "",
        email.value ? `<span class="text-slate-300">EMAIL:</span> ${escapeHTML(email.value)}` : "",
      ].filter(Boolean).join("<br>");
      reviewDetails.innerHTML = parts || "—";
      if (photoDataURL) {
        reviewPhoto.src = photoDataURL;
        reviewPhoto.classList.remove("hidden");
        reviewPhotoPlaceholder.classList.add("hidden");
      }
      if (signatureDataURL) {
        reviewSignature.src = signatureDataURL;
      }
    }

    // Local storage helpers
    const KEY = 'lc_apps';
    function loadApps() {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
    }
    function saveApps(list) {
      localStorage.setItem(KEY, JSON.stringify(list));
    }

    // Submit
    $("#regForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

      // Stub Number
      const now = new Date();
      const pad = (n) => String(n).padStart(2,"0");
      const stamp = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      const rnd = Math.floor(Math.random()*900+100);
      const claimNo = `LC-${stamp}-${rnd}`;

      // Fill stub
      stubNumber.textContent = claimNo;
      stubName.textContent = fullName.value.trim().toUpperCase();
      stubAddress.textContent = address.value.trim().toUpperCase();
      stubDate.textContent = now.toLocaleString();

      // Save record (demo: local only)
      const record = {
        id: claimNo,
        name: fullName.value.trim().toUpperCase(),
        address: address.value.trim().toUpperCase(),
        contact: (contact.value || "").trim().toUpperCase(),
        email: (email.value || "").trim().toUpperCase(),
        date: now.toISOString(),
        photo: photoDataURL || "",
        signature: signatureDataURL || "",
        claimed: false
      };
      const apps = loadApps();
      apps.unshift(record);
      saveApps(apps);


      // Show stub
      formCard.classList.add("hidden");
      stubArea.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Download stub as image
    document.getElementById("downloadStub").addEventListener("click", async () => {
      const node = document.getElementById("stubArea").querySelector(".bg-white");
      const rect = node.getBoundingClientRect();
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);

      const xml = new XMLSerializer().serializeToString(node);
      const data = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
          <foreignObject width="100%" height="100%">${xml}</foreignObject>
        </svg>`;
      const svgBlob = new Blob([data], {type: "image/svg+xml;charset=utf-8"});
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `${stubNumber.textContent}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }, "image/png");
      };
      img.onerror = () => alert("If the download is blocked, please use Print instead.");
      img.src = url;
    });

    // New Registration reset
    document.getElementById("newReg").addEventListener("click", () => {
      fullName.value = "";
      address.value = "";
      contact.value = "";
      email.value = "";
      photoInput.value = "";
      photoDataURL = "";
      signatureDataURL = "";
      photoPreview.classList.add("hidden");
      photoPlaceholder.classList.remove("hidden");
      reviewPhoto.classList.add("hidden");
      reviewPhotoPlaceholder.classList.remove("hidden");
      reviewSignature.removeAttribute("src");
      sizeCanvas();
      currentStep = 1;
      updateStepper();
      stubArea.classList.add("hidden");
      formCard.classList.remove("hidden");
      showTab('reg');
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // ADMIN PORTAL LIST
    const tbody = $('#appsTbody');
    const emptyState = $('#emptyState');
    const searchBox = $('#searchBox');
    const refreshBtn = $('#refreshList');
    const clearAllBtn = $('#clearAll');

    function matchesQuery(rec, q) {
      if (!q) return true;
      const hay = `${rec.id} ${rec.name} ${rec.address}`.toUpperCase();
      return hay.includes(q.toUpperCase());
    }

    function renderList() {
      const apps = loadApps();
      const q = searchBox.value.trim();
      const filtered = apps.filter(r => matchesQuery(r, q));
      tbody.innerHTML = "";
      if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
        return;
      }
      emptyState.classList.add('hidden');
      filtered.forEach(rec => {
        const tr = document.createElement('tr');
        tr.className = "bg-white/10 hover:bg-white/15 transition";
        tr.innerHTML = `
          <td class="px-3 py-3 align-top"><div class="font-semibold">${rec.id}</div></td>
          <td class="px-3 py-3 align-top">
            ${rec.photo ? `<img src="${rec.photo}" alt="Photo" class="w-12 h-12 rounded-lg object-cover ring-2 ring-white/20"/>` : '<span class="text-indigo-200 text-xs">NONE</span>'}
          </td>
          <td class="px-3 py-3 align-top">
            ${rec.signature ? `<img src="${rec.signature}" alt="Signature" class="h-12 max-w-[96px] object-contain bg-white rounded-lg ring-1 ring-white/20 p-1"/>` : '<span class="text-indigo-200 text-xs">NONE</span>'}
          </td>
          <td class="px-3 py-3 align-top">${escapeHTML(rec.name)}</td>
          <td class="px-3 py-3 align-top">${escapeHTML(rec.address)}</td>
          <td class="px-3 py-3 align-top">${escapeHTML(rec.contact || '')}</td>
          <td class="px-3 py-3 align-top">${escapeHTML(rec.email || '')}</td>
          <td class="px-3 py-3 align-top">${new Date(rec.date).toLocaleString()}</td>
          <td class="px-3 py-3 align-top">
            ${rec.claimed ? '<span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-200 px-2 py-1 text-xs">CLAIMED</span>' : '<span class="inline-flex items-center gap-1 rounded-full bg-amber-500/20 text-amber-100 px-2 py-1 text-xs">NOT CLAIMED</span>'}
          </td>
          <td class="px-3 py-3 align-top">
            <div class="flex justify-end gap-2">
              <button data-id="${rec.id}" class="btn-claim rounded-lg px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white transition">Mark Claimed</button>
              <button data-id="${rec.id}" class="btn-unclaim rounded-lg px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white transition">Mark Unclaimed</button>
              <button data-id="${rec.id}" class="btn-view rounded-lg px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white transition">View</button>
              <button data-id="${rec.id}" class="btn-delete rounded-lg px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white transition">Delete</button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });

      // Attach actions
      $$('.btn-view').forEach(btn=>{
        btn.addEventListener('click', ()=> openDetail(btn.getAttribute('data-id')));
      });
      $$('.btn-delete').forEach(btn=>{
        btn.addEventListener('click', ()=> deleteRecord(btn.getAttribute('data-id')));
      });
      $$('.btn-claim').forEach(btn=>{
        btn.addEventListener('click', ()=> setClaimed(btn.getAttribute('data-id'), true));
      });
      $$('.btn-unclaim').forEach(btn=>{
        btn.addEventListener('click', ()=> setClaimed(btn.getAttribute('data-id'), false));
      });
    }

    refreshBtn.addEventListener('click', renderList);
    searchBox.addEventListener('input', renderList);
    clearAllBtn.addEventListener('click', ()=>{
      if (!confirm('CLEAR ALL APPLICATIONS? THIS CANNOT BE UNDONE.')) return;
      saveApps([]);
      renderList();
    });

    // DETAIL MODAL
    const modal = $('#detailModal');
    const mClaimNo = $('#mClaimNo');
    const mName = $('#mName');
    const mAddress = $('#mAddress');
    const mDate = $('#mDate');
    const mPhoto = $('#mPhoto');
    const mSign = $('#mSign');
    const mOpenStub = $('#mOpenStub');
    const mDelete = $('#mDelete');
    let currentDetailId = null;

    function openDetail(id) {
      const rec = loadApps().find(r => r.id === id);
      if (!rec) return;
      currentDetailId = id;
      mClaimNo.textContent = rec.id;
      mName.textContent = rec.name;
      mAddress.textContent = rec.address;
      mDate.textContent = new Date(rec.date).toLocaleString();
      mPhoto.src = rec.photo || "";
      mSign.src = rec.signature || "";
      modal.classList.remove('hidden');
    }
    $('#closeModal').addEventListener('click', ()=> modal.classList.add('hidden'));

    mDelete.addEventListener('click', ()=>{
      if (!currentDetailId) return;
      if (!confirm('DELETE THIS APPLICATION?')) return;
      deleteRecord(currentDetailId);
      modal.classList.add('hidden');
    });

    function deleteRecord(id) {
      const apps = loadApps().filter(r => r.id !== id);
      saveApps(apps);
      renderList();
    }

    function setClaimed(id, value) {
      const apps = loadApps();
      const idx = apps.findIndex(r => r.id === id);
      if (idx !== -1) {
        apps[idx].claimed = value;
        saveApps(apps);
        renderList();
      }
    }

    // Re-open stub from modal
    mOpenStub.addEventListener('click', ()=>{
      if (!currentDetailId) return;
      const rec = loadApps().find(r => r.id === currentDetailId);
      if (!rec) return;
      // Fill stub area with selected record
      $('#stubNumber').textContent = rec.id;
      $('#stubName').textContent = rec.name;
      $('#stubAddress').textContent = rec.address;
      $('#stubDate').textContent = new Date(rec.date).toLocaleString();

      // Show stub and hide form
      formCard.classList.add("hidden");
      stubArea.classList.remove("hidden");
      modal.classList.add('hidden');
      showTab('reg');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Init UI
    updateStepper();
    showTab('reg');

  </script>
<script>(function(){function c(){var b=a.contentDocument||a.contentWindow.document;if(b){var d=b.createElement('script');d.innerHTML="window.__CF$cv$params={r:'96fd8cb1b080f8e6',t:'MTc1NTMxMTg0NC4wMDAwMDA='};var a=document.createElement('script');a.nonce='';a.src='/cdn-cgi/challenge-platform/scripts/jsd/main.js';document.getElementsByTagName('head')[0].appendChild(a);";b.getElementsByTagName('head')[0].appendChild(d)}}if(document.body){var a=document.createElement('iframe');a.height=1;a.width=1;a.style.position='absolute';a.style.top=0;a.style.left=0;a.style.border='none';a.style.visibility='hidden';document.body.appendChild(a);if('loading'!==document.readyState)c();else if(window.addEventListener)document.addEventListener('DOMContentLoaded',c);else{var e=document.onreadystatechange||function(){};document.onreadystatechange=function(b){e(b);'loading'!==document.readyState&&(document.onreadystatechange=e,c())}}}})();