// ===== Dinamik Toast Bildirim Yardımcısı =====
window.showCafeToast = (message, type = "info", durationMs = 4000) => {
    const container = document.getElementById("cafeToastContainer");
    if (!container || !message) return;

    const iconMap = {
        success: "bi-check-circle-fill",
        error: "bi-exclamation-octagon-fill",
        warning: "bi-exclamation-triangle-fill",
        info: "bi-info-circle-fill"
    };

    const toast = document.createElement("div");
    toast.className = `cafe-toast cafe-toast-${type}`;
    toast.setAttribute("role", "status");
    toast.innerHTML = `
        <i class="bi ${iconMap[type] || iconMap.info} cafe-toast-icon"></i>
        <div class="cafe-toast-body"></div>
        <button type="button" class="cafe-toast-close" aria-label="Kapat">&times;</button>
    `;
    toast.querySelector(".cafe-toast-body").textContent = message;

    const dismiss = () => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 250);
    };

    toast.querySelector(".cafe-toast-close").addEventListener("click", dismiss);
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));
    if (durationMs > 0) {
        setTimeout(dismiss, durationMs);
    }
};

document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.querySelector("input[type=search]");
    const checkboxes = document.querySelectorAll(".filter");
    const gameCards = document.querySelectorAll(".game-cards");
    const countText = document.getElementById("gameCountText");
    const clearBtn = document.getElementById("clearFiltersBtn");
    const emptyMessage = document.getElementById("noGamesMessage");
    const resetButtons = document.querySelectorAll(".js-reset-filters");

    if (gameCards.length > 0) {
        const filterGames = () => {
            const searchText = searchInput ? searchInput.value.trim().toLowerCase() : "";

            const activeFilters = {};
            let hasActiveCheckbox = false;
            checkboxes.forEach(cb => {
                if (cb.checked) {
                    hasActiveCheckbox = true;
                    if (!activeFilters[cb.name]) activeFilters[cb.name] = [];
                    activeFilters[cb.name].push(cb.value.toLowerCase());
                }
            });

            const hasAnyFilter = searchText.length > 0 || hasActiveCheckbox;
            let visibleCount = 0;

            gameCards.forEach(card => {
                const cardTitle = (card.dataset.title || "").toLowerCase();
                const matchesSearch = cardTitle.includes(searchText);

                let matchesFilters = true;
                for (const filterName in activeFilters) {
                    const cardValue = (card.dataset[filterName] || "").toLowerCase();

                    if (!activeFilters[filterName].includes(cardValue)) {
                        matchesFilters = false;
                        break;
                    }
                }

                if (matchesFilters && matchesSearch) {
                    card.classList.remove("d-none");
                    visibleCount++;
                } else {
                    card.classList.add("d-none");
                }
            });

            if (countText) {
                countText.innerHTML = `<i class="bi bi-grid-fill"></i> ${visibleCount} oyun listeleniyor`;
            }

            if (clearBtn) {
                clearBtn.classList.toggle("d-none", !hasAnyFilter);
            }

            if (emptyMessage) {
                emptyMessage.classList.toggle("d-none", visibleCount > 0);
            }
        };

        const resetAllFilters = () => {
            if (searchInput) searchInput.value = "";
            checkboxes.forEach(cb => { cb.checked = false; });
            filterGames();
        };

        if (searchInput) {
            searchInput.addEventListener("input", filterGames);
        }

        checkboxes.forEach(cb => {
            cb.addEventListener("change", filterGames);
        });

        if (clearBtn) {
            clearBtn.addEventListener("click", resetAllFilters);
        }

        resetButtons.forEach(btn => {
            btn.addEventListener("click", resetAllFilters);
        });
    }

    const detailDesc = document.getElementById("detailDesc");
    const toggleDescBtn = document.getElementById("toggleDescBtn");
    if (detailDesc && toggleDescBtn) {
        toggleDescBtn.addEventListener("click", () => {
            const isCollapsed = detailDesc.classList.toggle("detail-desc-collapsed");
            toggleDescBtn.innerHTML = isCollapsed
                ? 'Devamını Oku <i class="bi bi-chevron-down"></i>'
                : 'Daha Az Göster <i class="bi bi-chevron-up"></i>';
        });
    }

    // ===== Rezervasyon Sayfası Etkileşimi =====
    const reservationForm = document.getElementById("reservationForm");
    if (reservationForm) {
        const resDate = document.getElementById("resDate");
        const resStartTime = document.getElementById("resStartTime");
        const resEndTime = document.getElementById("resEndTime");
        const resGuestCount = document.getElementById("resGuestCount");
        const tablesContainer = document.getElementById("tablesContainer");
        const gamesContainer = document.getElementById("gamesContainer");
        const loadingBadge = document.getElementById("availabilityLoading");
        const slotAlert = document.getElementById("slotValidationAlert");
        const slotAlertText = document.getElementById("slotValidationText");
        const resGameSearch = document.getElementById("resGameSearch");

        const summaryDate = document.getElementById("summaryDate");
        const summaryTime = document.getElementById("summaryTime");
        const summaryGuests = document.getElementById("summaryGuests");
        const summaryTable = document.getElementById("summaryTable");
        const summaryGames = document.getElementById("summaryGames");

        const formatDateTR = (isoDate) => {
            if (!isoDate || !isoDate.includes("-")) return isoDate || "-";
            const [y, m, d] = isoDate.split("-");
            return `${d}.${m}.${y}`;
        };

        const updateSummary = () => {
            if (summaryDate && resDate) {
                summaryDate.textContent = formatDateTR(resDate.value);
            }
            if (summaryTime && resStartTime && resEndTime) {
                const startLabel = resStartTime.value ? resStartTime.value.slice(0, 5) : "--:--";
                const endLabel = resEndTime.value ? resEndTime.value.slice(0, 5) : "--:--";
                summaryTime.textContent = `${startLabel} – ${endLabel}`;
            }
            if (summaryGuests && resGuestCount) {
                summaryGuests.textContent = `${resGuestCount.value || 1} Kişi`;
            }
            if (summaryTable && tablesContainer) {
                const checkedRadio = tablesContainer.querySelector(".table-radio-input:checked");
                if (checkedRadio) {
                    const card = checkedRadio.closest(".table-option-card");
                    summaryTable.textContent = card ? card.dataset.tableLabel : `Masa #${checkedRadio.value}`;
                } else {
                    summaryTable.textContent = "Henüz seçilmedi";
                }
            }
            if (summaryGames && gamesContainer) {
                const selectedChips = [];
                gamesContainer.querySelectorAll(".res-game-card").forEach(card => {
                    const input = card.querySelector(".qty-input");
                    const qty = parseInt(input?.value || "0", 10);
                    if (qty > 0) {
                        const title = card.dataset.gameDisplayTitle || "";
                        selectedChips.push(`<div class="summary-game-chip"><span>${title}</span><span>× ${qty}</span></div>`);
                    }
                });
                summaryGames.innerHTML = selectedChips.length > 0
                    ? selectedChips.join("")
                    : "Oyun seçilmedi (isteğe bağlı)";
            }
        };

        const bindTableSelection = () => {
            if (!tablesContainer) return;
            tablesContainer.querySelectorAll(".table-option-card").forEach(card => {
                card.addEventListener("click", (e) => {
                    if (card.classList.contains("disabled")) {
                        e.preventDefault();
                        return;
                    }
                    tablesContainer.querySelectorAll(".table-option-card").forEach(c => c.classList.remove("selected"));
                    card.classList.add("selected");
                    const radio = card.querySelector(".table-radio-input");
                    if (radio) radio.checked = true;
                    updateSummary();
                });
            });
        };

        const updateGameCardState = (card) => {
            const input = card.querySelector(".qty-input");
            const decBtn = card.querySelector(".js-qty-dec");
            const incBtn = card.querySelector(".js-qty-inc");
            const maxAvailable = parseInt(card.dataset.maxAvailable || "0", 10);
            let qty = parseInt(input?.value || "0", 10);

            if (qty > maxAvailable) qty = maxAvailable;
            if (qty < 0) qty = 0;

            if (input) {
                input.value = qty;
                input.max = maxAvailable;
            }
            if (decBtn) decBtn.disabled = qty <= 0;
            if (incBtn) incBtn.disabled = maxAvailable <= 0 || qty >= maxAvailable;

            card.classList.toggle("selected", qty > 0);
            card.classList.toggle("out-of-stock", maxAvailable <= 0);
        };

        if (gamesContainer) {
            gamesContainer.addEventListener("click", (e) => {
                const btn = e.target.closest(".qty-btn");
                if (!btn) return;
                const card = btn.closest(".res-game-card");
                const input = card?.querySelector(".qty-input");
                if (!card || !input) return;

                const maxAvailable = parseInt(card.dataset.maxAvailable || "0", 10);
                let qty = parseInt(input.value || "0", 10);

                if (btn.classList.contains("js-qty-inc") && qty < maxAvailable) {
                    qty++;
                } else if (btn.classList.contains("js-qty-dec") && qty > 0) {
                    qty--;
                }

                input.value = qty;
                updateGameCardState(card);
                updateSummary();
            });
        }

        if (resGameSearch && gamesContainer) {
            resGameSearch.addEventListener("input", () => {
                const q = resGameSearch.value.trim().toLowerCase();
                gamesContainer.querySelectorAll(".res-game-card").forEach(card => {
                    const title = (card.dataset.gameTitle || "").toLowerCase();
                    card.classList.toggle("d-none", q.length > 0 && !title.includes(q));
                });
            });
        }

        const refreshAvailability = async () => {
            if (!resDate || !resStartTime || !resEndTime || !resGuestCount) return;

            const dateVal = resDate.value;
            const startVal = resStartTime.value;
            const endVal = resEndTime.value;
            const guestsVal = parseInt(resGuestCount.value || "1", 10);

            if (startVal >= endVal) {
                if (slotAlert && slotAlertText) {
                    slotAlertText.textContent = "Bitiş saati başlangıç saatinden sonra olmalıdır.";
                    slotAlert.classList.remove("d-none");
                }
                updateSummary();
                return;
            } else if (slotAlert) {
                slotAlert.classList.add("d-none");
            }

            if (loadingBadge) loadingBadge.classList.remove("d-none");

            const prevSelectedTableId = tablesContainer?.querySelector(".table-radio-input:checked")?.value || null;

            try {
                const params = new URLSearchParams({
                    date: dateVal,
                    startTime: startVal,
                    endTime: endVal,
                    guestCount: String(guestsVal)
                });

                const response = await fetch(`/api/Reservations/availability?${params.toString()}`);
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    window.showCafeToast(data.message || "Müsaitlik bilgisi alınamadı.", "error");
                    return;
                }

                if (tablesContainer) {
                    if (!data.tables || data.tables.length === 0) {
                        tablesContainer.innerHTML = `
                            <div class="empty-slot-box">
                                <i class="bi bi-calendar-x"></i>
                                <p class="mb-0 fw-semibold">Seçilen tarih, saat ve kişi sayısı için müsait masa bulunamadı.</p>
                                <small class="text-muted">Farklı bir saat aralığı veya kişi sayısı deneyebilirsiniz.</small>
                            </div>`;
                    } else {
                        const minCap = Math.min(...data.tables.map(t => t.capacity));
                        tablesContainer.innerHTML = data.tables.map(t => {
                            const minGuestsReq = Math.floor(t.capacity / 2) + 1;
                            const isTooLarge = guestsVal * 2 <= t.capacity && t.capacity > minCap;
                            const selected = !isTooLarge && String(t.id) === String(prevSelectedTableId);
                            return `
                                <label class="table-option-card ${selected ? "selected" : ""} ${isTooLarge ? "disabled" : ""}"
                                       data-table-id="${t.id}"
                                       data-table-label="Masa ${t.tableNumber} (${t.capacity} kişilik)"
                                       title="${isTooLarge ? `Bu masa için en az ${minGuestsReq} kişi gereklidir.` : ""}">
                                    <input type="radio" name="Input.CafeTableId" value="${t.id}" class="d-none table-radio-input" ${selected ? "checked" : ""} ${isTooLarge ? "disabled" : ""} />
                                    <span class="table-status-dot ${isTooLarge ? "table-status-disabled" : ""}">${isTooLarge ? `Min ${minGuestsReq} Kişi` : "Müsait"}</span>
                                    <i class="bi bi-table table-icon"></i>
                                    <span class="fw-bold fs-5">Masa ${t.tableNumber}</span>
                                    <span class="text-muted small"><i class="bi bi-people-fill"></i> En fazla ${t.capacity} kişi</span>
                                </label>`;
                        }).join("");
                        bindTableSelection();
                    }
                }

                if (gamesContainer && Array.isArray(data.games)) {
                    const availabilityMap = new Map(data.games.map(g => [String(g.boardGameId), g]));
                    gamesContainer.querySelectorAll(".res-game-card").forEach(card => {
                        const info = availabilityMap.get(String(card.dataset.gameId));
                        if (!info) return;

                        const avail = info.availableCopiesForSlot;
                        card.dataset.maxAvailable = String(avail);

                        const badge = card.querySelector(".res-game-stock-badge");
                        if (badge) {
                            badge.textContent = avail <= 0 ? "Bu saatte dolu" : `Müsait: ${avail}/${info.totalCopies}`;
                            badge.classList.toggle("stock-out", avail <= 0);
                            badge.classList.toggle("stock-available", avail > 0);
                        }
                        updateGameCardState(card);
                    });
                }
            } finally {
                if (loadingBadge) loadingBadge.classList.add("d-none");
                updateSummary();
            }
        };

        document.querySelectorAll(".reservation-trigger").forEach(el => {
            el.addEventListener("change", refreshAvailability);
        });

        bindTableSelection();
        updateSummary();
    }

    // ===== Rezervasyonlarım: API ile Dinamik İptal & Not Güncelleme =====
    const cancelForms = document.querySelectorAll(".js-api-cancel-form");
    cancelForms.forEach(form => {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!confirm("Bu rezervasyonu iptal etmek istediğinize emin misiniz?")) return;

            const reservationId = form.dataset.reservationId;
            const card = form.closest(".my-res-card");
            const submitBtn = form.querySelector("button[type=submit]");
            if (submitBtn) submitBtn.disabled = true;

            try {
                const response = await fetch(`/api/Reservations/${reservationId}`, {
                    method: "DELETE",
                    headers: { "Accept": "application/json" }
                });
                const payload = await response.json().catch(() => ({}));

                if (!response.ok) {
                    window.showCafeToast(payload.message || "Rezervasyon iptal edilemedi.", "error");
                    if (submitBtn) submitBtn.disabled = false;
                    return;
                }

                if (card) {
                    const prevStatus = card.dataset.reservationStatus;
                    card.dataset.reservationStatus = "Cancelled";
                    card.classList.add("my-res-card-muted");

                    const badge = card.querySelector(".js-res-status-badge");
                    if (badge) {
                        badge.className = "res-status-badge status-cancelled js-res-status-badge";
                        badge.innerHTML = '<i class="bi bi-x-circle-fill"></i> İptal Edildi';
                    }

                    const actions = card.querySelector(".js-res-actions");
                    if (actions) actions.remove();
                    const editor = card.querySelector(".js-res-note-editor");
                    if (editor) editor.remove();

                    const statPending = document.getElementById("statPending");
                    const statApproved = document.getElementById("statApproved");
                    const statClosed = document.getElementById("statClosed");
                    if (prevStatus === "Pending" && statPending) {
                        statPending.textContent = String(Math.max(0, parseInt(statPending.textContent || "0", 10) - 1));
                    } else if (prevStatus === "Approved" && statApproved) {
                        statApproved.textContent = String(Math.max(0, parseInt(statApproved.textContent || "0", 10) - 1));
                    }
                    if (statClosed) {
                        statClosed.textContent = String(parseInt(statClosed.textContent || "0", 10) + 1);
                    }
                }

                window.showCafeToast(payload.message || "Rezervasyonunuz iptal edildi.", "success");
            } catch {
                window.showCafeToast("Sunucuya bağlanılamadı. Lütfen tekrar deneyin.", "error");
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    });

    document.querySelectorAll(".my-res-card").forEach(card => {
        const editToggle = card.querySelector(".js-note-edit-toggle");
        const editor = card.querySelector(".js-res-note-editor");
        const cancelBtn = card.querySelector(".js-note-cancel");
        const saveBtn = card.querySelector(".js-note-save");
        const input = card.querySelector(".js-res-note-input");
        const noteBox = card.querySelector(".js-res-note-box");
        const noteText = card.querySelector(".js-res-note-text");

        if (!editToggle || !editor || !saveBtn || !input) return;

        editToggle.addEventListener("click", () => {
            editor.classList.toggle("d-none");
            if (!editor.classList.contains("d-none")) input.focus();
        });

        if (cancelBtn) {
            cancelBtn.addEventListener("click", () => editor.classList.add("d-none"));
        }

        saveBtn.addEventListener("click", async () => {
            const reservationId = card.dataset.reservationId;
            saveBtn.disabled = true;

            try {
                const response = await fetch(`/api/Reservations/${reservationId}`, {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify({ notes: input.value.trim() })
                });
                const payload = await response.json().catch(() => ({}));

                if (!response.ok) {
                    window.showCafeToast(payload.message || "Not güncellenemedi.", "error");
                    return;
                }

                const updatedNote = (payload.notes || "").trim();
                if (noteText) noteText.textContent = updatedNote;
                if (noteBox) noteBox.classList.toggle("d-none", updatedNote.length === 0);
                editor.classList.add("d-none");
                window.showCafeToast("Rezervasyon notunuz güncellendi.", "success");
            } catch {
                window.showCafeToast("Sunucuya bağlanılamadı. Lütfen tekrar deneyin.", "error");
            } finally {
                saveBtn.disabled = false;
            }
        });
    });

    // ===== Ana Sayfa: Canlı API Tabanlı Masa & Oyun Müsaitlik Önizleme =====
    const previewWidget = document.getElementById("availabilityPreviewWidget");
    if (previewWidget) {
        const previewDate = document.getElementById("previewDate");
        const previewStart = document.getElementById("previewStart");
        const previewEnd = document.getElementById("previewEnd");
        const previewGuests = document.getElementById("previewGuests");
        const previewCheckBtn = document.getElementById("previewCheckBtn");
        const previewLoading = document.getElementById("previewLoadingBadge");
        const previewTableCount = document.getElementById("previewTableCount");
        const previewGameCount = document.getElementById("previewGameCount");
        const previewTablesList = document.getElementById("previewTablesList");
        const previewGamesList = document.getElementById("previewGamesList");

        const loadPreviewAvailability = async (notifyUser = false) => {
            if (!previewDate || !previewStart || !previewEnd || !previewGuests) return;

            const dateVal = previewDate.value;
            const startVal = previewStart.value;
            const endVal = previewEnd.value;
            const guestsVal = parseInt(previewGuests.value || "2", 10);

            if (startVal >= endVal) {
                if (notifyUser) {
                    window.showCafeToast("Bitiş saati başlangıç saatinden sonra olmalıdır.", "warning");
                }
                return;
            }

            if (previewLoading) previewLoading.classList.remove("d-none");

            try {
                const params = new URLSearchParams({
                    date: dateVal,
                    startTime: startVal,
                    endTime: endVal,
                    guestCount: String(guestsVal)
                });
                const response = await fetch(`/api/Reservations/availability?${params.toString()}`);
                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    window.showCafeToast(data.message || "Müsaitlik bilgisi alınamadı.", "error");
                    return;
                }

                const rawTables = Array.isArray(data.tables) ? data.tables : [];
                const minCap = rawTables.length > 0 ? Math.min(...rawTables.map(t => t.capacity)) : 0;
                const eligibleTables = rawTables.filter(t => !(guestsVal * 2 <= t.capacity && t.capacity > minCap));

                const availableGames = (Array.isArray(data.games) ? data.games : [])
                    .filter(g => g.availableCopiesForSlot > 0);

                if (previewTableCount) previewTableCount.textContent = String(eligibleTables.length);
                if (previewGameCount) previewGameCount.textContent = String(availableGames.length);

                if (previewTablesList) {
                    previewTablesList.innerHTML = eligibleTables.length > 0
                        ? eligibleTables.map(t =>
                            `<span class="preview-chip"><i class="bi bi-table text-warning"></i> Masa ${t.tableNumber} <small class="text-muted">(${t.capacity} kişi)</small></span>`
                          ).join("")
                        : '<span class="small text-danger fw-semibold">Bu saat aralığında uygun boş masa yok.</span>';
                }

                if (previewGamesList) {
                    const topGames = availableGames.slice(0, 8);
                    previewGamesList.innerHTML = topGames.length > 0
                        ? topGames.map(g =>
                            `<a href="/OyunDetay?id=${g.boardGameId}" class="preview-chip preview-chip-game text-decoration-none">
                                ${g.title} <span class="preview-chip-stock">${g.availableCopiesForSlot}/${g.totalCopies}</span>
                            </a>`
                          ).join("")
                        : '<span class="small text-muted">Bu saatte stokta müsait oyun bulunmuyor.</span>';
                }

                if (notifyUser) {
                    const msg = eligibleTables.length > 0
                        ? `${eligibleTables.length} uygun masa ve ${availableGames.length} müsait oyun listelendi.`
                        : "Seçilen tarih ve saatte uygun masa bulunamadı.";
                    window.showCafeToast(msg, eligibleTables.length > 0 ? "success" : "warning");
                }
            } catch {
                if (notifyUser) {
                    window.showCafeToast("API bağlantısı kurulamadı.", "error");
                }
            } finally {
                if (previewLoading) previewLoading.classList.add("d-none");
            }
        };

        if (previewCheckBtn) {
            previewCheckBtn.addEventListener("click", () => loadPreviewAvailability(true));
        }

        [previewDate, previewStart, previewEnd, previewGuests].forEach(el => {
            if (el) el.addEventListener("change", () => loadPreviewAvailability(false));
        });

        loadPreviewAvailability(false);
    }

    // ===== Oyun Detay: API Tabanlı Saatlik Müsaitlik Önizlemesi =====
    const gameSlotPreview = document.getElementById("gameSlotPreview");
    if (gameSlotPreview) {
        const gameId = gameSlotPreview.dataset.gameId;
        const slotDate = document.getElementById("detailSlotDate");
        const slotStart = document.getElementById("detailSlotStart");
        const slotEnd = document.getElementById("detailSlotEnd");
        const slotCheckBtn = document.getElementById("detailSlotCheckBtn");
        const slotStatus = document.getElementById("detailSlotStatus");

        const checkGameSlot = async (notifyUser = false) => {
            if (!slotDate || !slotStart || !slotEnd || !slotStatus) return;

            if (slotStart.value >= slotEnd.value) {
                slotStatus.textContent = "Geçersiz saat aralığı";
                slotStatus.className = "stock-pill stock-out";
                if (notifyUser) {
                    window.showCafeToast("Bitiş saati başlangıç saatinden sonra olmalıdır.", "warning");
                }
                return;
            }

            slotStatus.textContent = "Kontrol ediliyor...";
            slotStatus.className = "stock-pill";

            try {
                const params = new URLSearchParams({
                    date: slotDate.value,
                    startTime: slotStart.value,
                    endTime: slotEnd.value,
                    guestCount: "2"
                });
                const response = await fetch(`/api/Reservations/availability?${params.toString()}`);
                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    slotStatus.textContent = "Bilgi alınamadı";
                    slotStatus.className = "stock-pill stock-out";
                    if (notifyUser) window.showCafeToast(data.message || "Müsaitlik sorgulanamadı.", "error");
                    return;
                }

                const gameInfo = (Array.isArray(data.games) ? data.games : [])
                    .find(g => String(g.boardGameId) === String(gameId));

                if (!gameInfo) {
                    slotStatus.textContent = "Stok bilgisi yok";
                    slotStatus.className = "stock-pill";
                    return;
                }

                const avail = gameInfo.availableCopiesForSlot;
                const total = gameInfo.totalCopies;
                if (avail > 0) {
                    slotStatus.textContent = `Bu saatte ${avail}/${total} kopya müsait`;
                    slotStatus.className = "stock-pill stock-available";
                    if (notifyUser) {
                        window.showCafeToast(`Seçilen saatte ${avail} kopya müsait, hemen rezerve edebilirsiniz.`, "success");
                    }
                } else {
                    slotStatus.textContent = "Bu saatte tüm kopyalar dolu";
                    slotStatus.className = "stock-pill stock-out";
                    if (notifyUser) {
                        window.showCafeToast("Bu oyun seçilen saat aralığında dolu görünüyor.", "warning");
                    }
                }
            } catch {
                slotStatus.textContent = "Bağlantı hatası";
                slotStatus.className = "stock-pill stock-out";
                if (notifyUser) window.showCafeToast("API bağlantısı kurulamadı.", "error");
            }
        };

        if (slotCheckBtn) slotCheckBtn.addEventListener("click", () => checkGameSlot(true));
        [slotDate, slotStart, slotEnd].forEach(el => {
            if (el) el.addEventListener("change", () => checkGameSlot(false));
        });

        checkGameSlot(false);
    }

    // ===== Gamemaster Yönetim Paneli (Dashboard API Entegrasyonu) =====
    const gmDashboard = document.getElementById("gamemasterDashboard");
    if (gmDashboard) {
        const resBody = document.getElementById("adminReservationsBody");
        const gamesBody = document.getElementById("adminGamesBody");
        const statPending = document.getElementById("adminStatPending");
        const statApproved = document.getElementById("adminStatApproved");
        const statGames = document.getElementById("adminStatGames");
        const resSearch = document.getElementById("adminResSearch");
        const gameSearch = document.getElementById("adminGameSearch");
        const filterChips = document.querySelectorAll("#adminResFilterGroup .gm-filter-chip");
        const refreshAllBtn = document.getElementById("adminRefreshAllBtn");

        let allReservations = [];
        let allGames = [];
        let activeResStatus = "ALL";

        const escapeHtml = (str) => String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

        const statusMeta = {
            Pending: { text: "Onay Bekliyor", cls: "status-pending", icon: "bi-hourglass-split" },
            Approved: { text: "Onaylandı", cls: "status-approved", icon: "bi-check-circle-fill" },
            Cancelled: { text: "İptal Edildi", cls: "status-cancelled", icon: "bi-x-circle-fill" },
            Completed: { text: "Tamamlandı", cls: "status-completed", icon: "bi-flag-fill" }
        };

        const renderReservations = () => {
            if (!resBody) return;
            const q = (resSearch?.value || "").trim().toLowerCase();

            const filtered = allReservations.filter(r => {
                if (activeResStatus !== "ALL" && r.status !== activeResStatus) return false;
                if (q.length > 0) {
                    const hay = `${r.userFullName || ""} masa ${r.tableNumber} ${r.notes || ""}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                return true;
            });

            if (filtered.length === 0) {
                resBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Bu filtreye uygun rezervasyon bulunamadı.</td></tr>';
                return;
            }

            resBody.innerHTML = filtered.map(r => {
                const meta = statusMeta[r.status] || statusMeta.Completed;
                const dateParts = (r.reservationDate || "").split("-");
                const dateTR = dateParts.length === 3 ? `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}` : r.reservationDate;
                const timeRange = `${(r.startTime || "").slice(0, 5)} – ${(r.endTime || "").slice(0, 5)}`;
                const gamesHtml = Array.isArray(r.games) && r.games.length > 0
                    ? r.games.map(g => `<span class="badge bg-light text-dark border me-1">${escapeHtml(g.gameTitle)} ×${g.quantity}</span>`).join("")
                    : '<span class="text-muted small">Oyun yok</span>';
                const noteHtml = r.notes ? `<div class="small text-muted mt-1"><i class="bi bi-chat-left-text text-warning"></i> ${escapeHtml(r.notes)}</div>` : "";

                return `
                    <tr>
                        <td class="fw-semibold">#${r.id}</td>
                        <td>${escapeHtml(r.userFullName || "Kullanıcı")}</td>
                        <td class="text-nowrap">
                            <div class="fw-semibold">${dateTR}</div>
                            <small class="text-muted">${timeRange}</small>
                        </td>
                        <td class="text-nowrap">
                            <strong>Masa ${r.tableNumber}</strong>
                            <div class="small text-muted">${r.guestCount} kişi (kap. ${r.tableCapacity})</div>
                        </td>
                        <td>${gamesHtml}${noteHtml}</td>
                        <td><span class="res-status-badge ${meta.cls}"><i class="bi ${meta.icon}"></i> ${meta.text}</span></td>
                        <td class="text-end text-nowrap">
                            <div class="d-inline-flex gap-1">
                                ${r.status === "Pending" ? `<button type="button" class="btn btn-sm btn-success js-res-status-btn" data-id="${r.id}" data-status="1" title="Onayla"><i class="bi bi-check-lg"></i></button>` : ""}
                                ${r.status === "Approved" ? `<button type="button" class="btn btn-sm btn-secondary js-res-status-btn" data-id="${r.id}" data-status="3" title="Tamamlandı"><i class="bi bi-flag-fill"></i></button>` : ""}
                                ${(r.status === "Pending" || r.status === "Approved") ? `<button type="button" class="btn btn-sm btn-outline-warning js-res-status-btn" data-id="${r.id}" data-status="2" title="İptal Et"><i class="bi bi-slash-circle"></i></button>` : ""}
                                <button type="button" class="btn btn-sm btn-outline-danger js-res-delete-btn" data-id="${r.id}" title="Kalıcı Sil"><i class="bi bi-trash"></i></button>
                            </div>
                        </td>
                    </tr>`;
            }).join("");
        };

        const loadReservations = async () => {
            try {
                const res = await fetch("/api/Reservations", { headers: { "Accept": "application/json" } });
                if (!res.ok) throw new Error();
                allReservations = await res.json();
                if (statPending) statPending.textContent = String(allReservations.filter(r => r.status === "Pending").length);
                if (statApproved) statApproved.textContent = String(allReservations.filter(r => r.status === "Approved").length);
                renderReservations();
            } catch {
                if (resBody) resBody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">Rezervasyonlar yüklenemedi.</td></tr>';
            }
        };

        const renderGames = () => {
            if (!gamesBody) return;
            const q = (gameSearch?.value || "").trim().toLowerCase();
            const filtered = allGames.filter(g => q.length === 0 || (g.title || "").toLowerCase().includes(q));

            if (filtered.length === 0) {
                gamesBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Oyun bulunamadı.</td></tr>';
                return;
            }

            gamesBody.innerHTML = filtered.map(g => {
                const thumb = g.imageUrl
                    ? `<img src="${escapeHtml(g.imageUrl)}" alt="${escapeHtml(g.title)}" class="gm-game-mini-thumb" onerror="this.style.display='none';" />`
                    : `<div class="gm-game-mini-thumb d-flex align-items-center justify-content-center text-warning"><i class="bi bi-dice-5-fill"></i></div>`;

                return `
                    <tr>
                        <td>
                            <div class="d-flex align-items-center gap-2">
                                ${thumb}
                                <div>
                                    <div class="fw-bold">${escapeHtml(g.title)}</div>
                                    ${g.wikiPageId ? `<small class="text-muted"><i class="bi bi-globe2"></i> ${escapeHtml(g.wikiPageId)}</small>` : ""}
                                </div>
                            </div>
                        </td>
                        <td><span class="badge bg-dark">${escapeHtml(g.categoryName || "-")}</span></td>
                        <td class="text-nowrap">${g.minPlayers}-${g.maxPlayers} kişi · ${g.playTimeMinutes} dk</td>
                        <td class="text-nowrap">
                            <div class="d-inline-flex align-items-center gap-2">
                                <button type="button" class="qty-btn border rounded js-stock-step" data-id="${g.id}" data-delta="-1" ${g.availableCopies <= 0 ? "disabled" : ""}>−</button>
                                <span class="stock-pill ${g.availableCopies > 0 ? "stock-available" : "stock-out"}">${g.availableCopies} / ${g.totalCopies}</span>
                                <button type="button" class="qty-btn border rounded js-stock-step" data-id="${g.id}" data-delta="1" ${g.availableCopies >= g.totalCopies ? "disabled" : ""}>+</button>
                            </div>
                        </td>
                        <td class="text-end text-nowrap">
                            <button type="button" class="btn btn-sm btn-outline-dark me-1 js-game-edit-btn" data-id="${g.id}">
                                <i class="bi bi-pencil"></i> Düzenle
                            </button>
                            <button type="button" class="btn btn-sm btn-outline-danger js-game-delete-btn" data-id="${g.id}">
                                <i class="bi bi-trash"></i>
                            </button>
                        </td>
                    </tr>`;
            }).join("");
        };

        const loadGames = async () => {
            try {
                const res = await fetch("/api/BoardGames", { headers: { "Accept": "application/json" } });
                if (!res.ok) throw new Error();
                allGames = await res.json();
                if (statGames) statGames.textContent = String(allGames.length);
                renderGames();
            } catch {
                if (gamesBody) gamesBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger py-4">Oyun listesi yüklenemedi.</td></tr>';
            }
        };

        filterChips.forEach(chip => {
            chip.addEventListener("click", () => {
                filterChips.forEach(c => c.classList.remove("active"));
                chip.classList.add("active");
                activeResStatus = chip.dataset.status || "ALL";
                renderReservations();
            });
        });

        if (resSearch) resSearch.addEventListener("input", renderReservations);
        if (gameSearch) gameSearch.addEventListener("input", renderGames);

        if (resBody) {
            resBody.addEventListener("click", async (e) => {
                const statusBtn = e.target.closest(".js-res-status-btn");
                if (statusBtn) {
                    const id = statusBtn.dataset.id;
                    const newStatus = parseInt(statusBtn.dataset.status || "0", 10);
                    statusBtn.disabled = true;
                    try {
                        const res = await fetch(`/api/Reservations/${id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json", "Accept": "application/json" },
                            body: JSON.stringify({ status: newStatus })
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                            window.showCafeToast(data.message || "Durum güncellenemedi.", "error");
                            statusBtn.disabled = false;
                            return;
                        }
                        window.showCafeToast(`Rezervasyon #${id} durumu güncellendi.`, "success");
                        await loadReservations();
                    } catch {
                        window.showCafeToast("API bağlantısı kurulamadı.", "error");
                        statusBtn.disabled = false;
                    }
                    return;
                }

                const delBtn = e.target.closest(".js-res-delete-btn");
                if (delBtn) {
                    const id = delBtn.dataset.id;
                    if (!confirm(`Rezervasyon #${id} kalıcı olarak silinsin mi?`)) return;
                    delBtn.disabled = true;
                    try {
                        const res = await fetch(`/api/Reservations/${id}`, { method: "DELETE", headers: { "Accept": "application/json" } });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                            window.showCafeToast(data.message || "Rezervasyon silinemedi.", "error");
                            delBtn.disabled = false;
                            return;
                        }
                        window.showCafeToast(data.message || `Rezervasyon #${id} silindi.`, "success");
                        await loadReservations();
                    } catch {
                        window.showCafeToast("API bağlantısı kurulamadı.", "error");
                        delBtn.disabled = false;
                    }
                }
            });
        }

        if (gamesBody) {
            gamesBody.addEventListener("click", async (e) => {
                const stepBtn = e.target.closest(".js-stock-step");
                if (stepBtn) {
                    const id = parseInt(stepBtn.dataset.id || "0", 10);
                    const delta = parseInt(stepBtn.dataset.delta || "0", 10);
                    const game = allGames.find(g => g.id === id);
                    if (!game) return;

                    const nextAvail = Math.max(0, Math.min(game.totalCopies, game.availableCopies + delta));
                    if (nextAvail === game.availableCopies) return;

                    stepBtn.disabled = true;
                    try {
                        const res = await fetch(`/api/BoardGames/${id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json", "Accept": "application/json" },
                            body: JSON.stringify({
                                title: game.title,
                                description: game.description,
                                imageUrl: game.imageUrl,
                                wikiPageId: game.wikiPageId,
                                minPlayers: game.minPlayers,
                                maxPlayers: game.maxPlayers,
                                playTimeMinutes: game.playTimeMinutes,
                                totalCopies: game.totalCopies,
                                availableCopies: nextAvail,
                                categoryId: game.categoryId
                            })
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                            window.showCafeToast(data.message || "Stok güncellenemedi.", "error");
                            return;
                        }
                        window.showCafeToast(`"${game.title}" müsait stoğu ${nextAvail}/${game.totalCopies} olarak güncellendi.`, "success");
                        await loadGames();
                    } catch {
                        window.showCafeToast("API bağlantısı kurulamadı.", "error");
                    }
                    return;
                }

                const editBtn = e.target.closest(".js-game-edit-btn");
                if (editBtn) {
                    const id = parseInt(editBtn.dataset.id || "0", 10);
                    const game = allGames.find(g => g.id === id);
                    if (!game) return;

                    document.getElementById("editGameId").value = game.id;
                    document.getElementById("editGameTitle").value = game.title || "";
                    document.getElementById("editGameCategory").value = game.categoryId;
                    document.getElementById("editGameMinPlayers").value = game.minPlayers;
                    document.getElementById("editGameMaxPlayers").value = game.maxPlayers;
                    document.getElementById("editGamePlayTime").value = game.playTimeMinutes;
                    document.getElementById("editGameTotalCopies").value = game.totalCopies;
                    document.getElementById("editGameAvailableCopies").value = game.availableCopies;
                    document.getElementById("editGameImageUrl").value = game.imageUrl || "";
                    document.getElementById("editGameWikiId").value = game.wikiPageId || "";
                    document.getElementById("editGameDescription").value = game.description || "";

                    const modalEl = document.getElementById("editGameModal");
                    if (modalEl && window.bootstrap) {
                        window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
                    }
                    return;
                }

                const delBtn = e.target.closest(".js-game-delete-btn");
                if (delBtn) {
                    const id = parseInt(delBtn.dataset.id || "0", 10);
                    const game = allGames.find(g => g.id === id);
                    if (!confirm(`"${game?.title || "#" + id}" oyunu katalogdan silinsin mi?`)) return;
                    delBtn.disabled = true;
                    try {
                        const res = await fetch(`/api/BoardGames/${id}`, { method: "DELETE" });
                        if (!res.ok) {
                            const data = await res.json().catch(() => ({}));
                            window.showCafeToast(data.message || "Oyun silinemedi.", "error");
                            delBtn.disabled = false;
                            return;
                        }
                        window.showCafeToast(`"${game?.title || "Oyun"}" silindi.`, "success");
                        await loadGames();
                    } catch {
                        window.showCafeToast("API bağlantısı kurulamadı.", "error");
                        delBtn.disabled = false;
                    }
                }
            });
        }

        const addGameForm = document.getElementById("adminAddGameForm");
        if (addGameForm) {
            addGameForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const payload = {
                    title: document.getElementById("newGameTitle").value.trim(),
                    categoryId: parseInt(document.getElementById("newGameCategory").value, 10),
                    playTimeMinutes: parseInt(document.getElementById("newGamePlayTime").value, 10),
                    minPlayers: parseInt(document.getElementById("newGameMinPlayers").value, 10),
                    maxPlayers: parseInt(document.getElementById("newGameMaxPlayers").value, 10),
                    totalCopies: parseInt(document.getElementById("newGameTotalCopies").value, 10),
                    availableCopies: parseInt(document.getElementById("newGameAvailableCopies").value, 10),
                    imageUrl: document.getElementById("newGameImageUrl").value.trim() || null,
                    wikiPageId: document.getElementById("newGameWikiId").value.trim() || null,
                    description: document.getElementById("newGameDescription").value.trim() || null
                };

                try {
                    const res = await fetch("/api/BoardGames", {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Accept": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        window.showCafeToast(data.message || "Oyun eklenemedi. Alanları kontrol edin.", "error");
                        return;
                    }
                    window.showCafeToast(`"${data.title}" kataloğa eklendi.`, "success");
                    addGameForm.reset();
                    await loadGames();
                } catch {
                    window.showCafeToast("API bağlantısı kurulamadı.", "error");
                }
            });
        }

        const editGameForm = document.getElementById("adminEditGameForm");
        if (editGameForm) {
            editGameForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const id = document.getElementById("editGameId").value;
                const payload = {
                    title: document.getElementById("editGameTitle").value.trim(),
                    categoryId: parseInt(document.getElementById("editGameCategory").value, 10),
                    minPlayers: parseInt(document.getElementById("editGameMinPlayers").value, 10),
                    maxPlayers: parseInt(document.getElementById("editGameMaxPlayers").value, 10),
                    playTimeMinutes: parseInt(document.getElementById("editGamePlayTime").value, 10),
                    totalCopies: parseInt(document.getElementById("editGameTotalCopies").value, 10),
                    availableCopies: parseInt(document.getElementById("editGameAvailableCopies").value, 10),
                    imageUrl: document.getElementById("editGameImageUrl").value.trim() || null,
                    wikiPageId: document.getElementById("editGameWikiId").value.trim() || null,
                    description: document.getElementById("editGameDescription").value.trim() || null
                };

                try {
                    const res = await fetch(`/api/BoardGames/${id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json", "Accept": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        window.showCafeToast(data.message || "Oyun güncellenemedi.", "error");
                        return;
                    }
                    const modalEl = document.getElementById("editGameModal");
                    if (modalEl && window.bootstrap) {
                        window.bootstrap.Modal.getOrCreateInstance(modalEl).hide();
                    }
                    window.showCafeToast(`"${data.title}" güncellendi.`, "success");
                    await loadGames();
                } catch {
                    window.showCafeToast("API bağlantısı kurulamadı.", "error");
                }
            });
        }

        // ===== Wikipedia API'den Oyun Çekme =====
        const wikiForm = document.getElementById("adminWikiImportForm");
        const wikiImportInfo = document.getElementById("wikiImportInfo");
        if (wikiForm) {
            wikiForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const submitBtn = wikiForm.querySelector("button[type=submit]");
                const payload = {
                    title: document.getElementById("wikiGameTitle").value.trim(),
                    categoryId: parseInt(document.getElementById("wikiGameCategory").value, 10),
                    totalCopies: parseInt(document.getElementById("wikiGameCopies").value, 10)
                };

                if (submitBtn) submitBtn.disabled = true;
                try {
                    const res = await fetch("/api/BoardGames/import-wiki", {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Accept": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        window.showCafeToast(data.message || "Wikipedia'dan oyun çekilemedi.", "error");
                        return;
                    }
                    window.showCafeToast(`"${data.title}" Wikipedia'dan çekilip kataloğa eklendi.`, "success");
                    if (wikiImportInfo) {
                        wikiImportInfo.className = "alert alert-success border mt-3 mb-0 small";
                        wikiImportInfo.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i> <strong>${escapeHtml(data.title)}</strong> başarıyla eklendi (${data.minPlayers}-${data.maxPlayers} oyuncu, ${data.playTimeMinutes} dk, ${data.totalCopies} kopya).`;
                    }
                    wikiForm.reset();
                    await loadGames();
                } catch {
                    window.showCafeToast("API bağlantısı kurulamadı.", "error");
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        }

        // ===== Masa Yönetimi (Listeleme, Ekleme, Kapasite & Aktif/Pasif) =====
        const tablesBody = document.getElementById("adminTablesBody");
        const statTables = document.getElementById("adminStatTables");

        const renderTables = (tables) => {
            if (statTables) {
                const activeCount = tables.filter(t => t.isActive).length;
                statTables.textContent = `${activeCount} / ${tables.length}`;
            }
            if (!tablesBody) return;
            if (tables.length === 0) {
                tablesBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">Henüz masa eklenmemiş.</td></tr>';
                return;
            }
            tablesBody.innerHTML = tables.map(t => `
                <tr data-table-id="${t.id}">
                    <td class="fw-bold">Masa ${t.tableNumber}</td>
                    <td><span class="badge bg-dark">${t.capacity} Kişilik</span></td>
                    <td>
                        <span class="stock-pill ${t.isActive ? "stock-available" : "stock-out"}">
                            ${t.isActive ? "Aktif" : "Pasif"}
                        </span>
                    </td>
                    <td class="text-end">
                        <div class="d-inline-flex align-items-center gap-2">
                            <input type="number"
                                   class="form-control form-control-sm js-table-capacity-input"
                                   style="width: 72px;"
                                   min="2"
                                   max="20"
                                   value="${t.capacity}"
                                   aria-label="Masa ${t.tableNumber} Kapasite" />
                            <button type="button" class="btn btn-sm btn-outline-dark js-table-update-btn" data-table-id="${t.id}">
                                Güncelle
                            </button>
                            <button type="button" class="btn btn-sm ${t.isActive ? "btn-outline-danger" : "btn-outline-success"} js-table-toggle-btn" data-table-id="${t.id}">
                                ${t.isActive ? "Pasife Al" : "Aktifleştir"}
                            </button>
                        </div>
                    </td>
                </tr>`).join("");
        };

        const loadTables = async () => {
            try {
                const res = await fetch("/api/CafeTables", { headers: { "Accept": "application/json" } });
                if (!res.ok) throw new Error();
                const tables = await res.json();
                renderTables(tables);
            } catch {
                window.showCafeToast("Masa listesi yenilenemedi.", "error");
            }
        };

        const addTableForm = document.getElementById("adminAddTableForm");
        if (addTableForm) {
            addTableForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const submitBtn = addTableForm.querySelector("button[type=submit]");
                const payload = {
                    tableNumber: parseInt(document.getElementById("newTableNumber").value, 10),
                    capacity: parseInt(document.getElementById("newTableCapacity").value, 10)
                };

                if (submitBtn) submitBtn.disabled = true;
                try {
                    const res = await fetch("/api/CafeTables", {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "Accept": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        window.showCafeToast(data.message || "Masa eklenemedi.", "error");
                        return;
                    }
                    window.showCafeToast(`Masa ${data.tableNumber} (${data.capacity} kişilik) eklendi.`, "success");
                    addTableForm.reset();
                    await loadTables();
                } catch {
                    window.showCafeToast("API bağlantısı kurulamadı.", "error");
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        }

        if (tablesBody) {
            tablesBody.addEventListener("click", async (e) => {
                const updateBtn = e.target.closest(".js-table-update-btn");
                if (updateBtn) {
                    const id = updateBtn.dataset.tableId;
                    const row = updateBtn.closest("tr");
                    const capInput = row?.querySelector(".js-table-capacity-input");
                    const capacity = parseInt(capInput?.value || "0", 10);

                    updateBtn.disabled = true;
                    try {
                        const res = await fetch(`/api/CafeTables/${id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json", "Accept": "application/json" },
                            body: JSON.stringify({ capacity })
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                            window.showCafeToast(data.message || "Masa kapasitesi güncellenemedi.", "error");
                            return;
                        }
                        window.showCafeToast(`Masa ${data.tableNumber} kapasitesi ${data.capacity} kişi olarak güncellendi.`, "success");
                        await loadTables();
                    } catch {
                        window.showCafeToast("API bağlantısı kurulamadı.", "error");
                    } finally {
                        updateBtn.disabled = false;
                    }
                    return;
                }

                const toggleBtn = e.target.closest(".js-table-toggle-btn");
                if (toggleBtn) {
                    const id = toggleBtn.dataset.tableId;
                    toggleBtn.disabled = true;
                    try {
                        const res = await fetch(`/api/CafeTables/${id}/toggle`, {
                            method: "PATCH",
                            headers: { "Accept": "application/json" }
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                            window.showCafeToast(data.message || "Masa durumu değiştirilemedi.", "error");
                            return;
                        }
                        window.showCafeToast(`Masa ${data.tableNumber} ${data.isActive ? "aktifleştirildi" : "pasife alındı"}.`, "success");
                        await loadTables();
                    } catch {
                        window.showCafeToast("API bağlantısı kurulamadı.", "error");
                    } finally {
                        toggleBtn.disabled = false;
                    }
                }
            });
        }

        if (refreshAllBtn) {
            refreshAllBtn.addEventListener("click", async () => {
                await Promise.all([loadReservations(), loadGames(), loadTables()]);
                window.showCafeToast("Yönetim paneli verileri yenilendi.", "info");
            });
        }

        loadReservations();
        loadGames();
        loadTables();
    }
});