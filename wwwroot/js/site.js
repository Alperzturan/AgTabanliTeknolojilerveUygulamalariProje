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
});