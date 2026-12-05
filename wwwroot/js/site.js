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
                    handler: "Availability",
                    reservationDate: dateVal,
                    startTime: startVal,
                    endTime: endVal,
                    guestCount: String(guestsVal)
                });

                const response = await fetch(`/Rezervasyon?${params.toString()}`);
                if (!response.ok) return;
                const data = await response.json();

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
});