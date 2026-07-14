import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, Trash2, Award, ChefHat, X, Loader2 } from "lucide-react";

const STORAGE_KEY = "supplier-ledger-data-v1";

const uid = () => Math.random().toString(36).slice(2, 9);

const DEFAULT_DATA = {
  suppliers: [],
  items: [],
  prices: {}, // `${itemId}::${supplierId}` -> number
  weights: { price: 60, quality: 20, reliability: 20 },
};

function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}

export default function SupplierLedger() {
  const [data, setData] = useState(DEFAULT_DATA);
  const [loaded, setLoaded] = useState(false);
  const [newSupplier, setNewSupplier] = useState("");
  const [newItem, setNewItem] = useState("");
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved

  // Load from storage
  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        if (res && res.value) {
          const parsed = JSON.parse(res.value);
          setData({ ...DEFAULT_DATA, ...parsed });
        }
      } catch (e) {
        // no saved data yet
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // Persist (debounced-ish via effect)
  useEffect(() => {
    if (!loaded) return;
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        await window.storage.set(STORAGE_KEY, JSON.stringify(data), false);
        setSaveState("saved");
      } catch (e) {
        setSaveState("idle");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [data, loaded]);

  const addSupplier = () => {
    const name = newSupplier.trim();
    if (!name) return;
    setData((d) => ({
      ...d,
      suppliers: [...d.suppliers, { id: uid(), name, quality: 3, reliability: 3 }],
    }));
    setNewSupplier("");
  };

  const addItem = () => {
    const name = newItem.trim();
    if (!name) return;
    setData((d) => ({ ...d, items: [...d.items, { id: uid(), name }] }));
    setNewItem("");
  };

  const removeSupplier = (id) => {
    setData((d) => {
      const prices = { ...d.prices };
      Object.keys(prices).forEach((k) => {
        if (k.endsWith(`::${id}`)) delete prices[k];
      });
      return { ...d, suppliers: d.suppliers.filter((s) => s.id !== id), prices };
    });
  };

  const removeItem = (id) => {
    setData((d) => {
      const prices = { ...d.prices };
      Object.keys(prices).forEach((k) => {
        if (k.startsWith(`${id}::`)) delete prices[k];
      });
      return { ...d, items: d.items.filter((i) => i.id !== id), prices };
    });
  };

  const updateSupplierRating = (id, field, value) => {
    setData((d) => ({
      ...d,
      suppliers: d.suppliers.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    }));
  };

  const setPrice = (itemId, supplierId, value) => {
    const key = `${itemId}::${supplierId}`;
    setData((d) => {
      const prices = { ...d.prices };
      if (value === "" || value === null) {
        delete prices[key];
      } else {
        const n = parseFloat(value);
        if (!isNaN(n) && n >= 0) prices[key] = n;
      }
      return { ...d, prices };
    });
  };

  const setWeight = (field, value) => {
    setData((d) => ({ ...d, weights: { ...d.weights, [field]: clamp(value, 0, 100) } }));
  };

  // Best price per item
  const bestPriceByItem = useMemo(() => {
    const out = {};
    data.items.forEach((item) => {
      let best = null;
      data.suppliers.forEach((s) => {
        const p = data.prices[`${item.id}::${s.id}`];
        if (p !== undefined && (best === null || p < best)) best = p;
      });
      out[item.id] = best;
    });
    return out;
  }, [data.items, data.suppliers, data.prices]);

  // Composite scores
  const ranking = useMemo(() => {
    const wTotal = data.weights.price + data.weights.quality + data.weights.reliability || 1;
    const wp = data.weights.price / wTotal;
    const wq = data.weights.quality / wTotal;
    const wr = data.weights.reliability / wTotal;

    return data.suppliers
      .map((s) => {
        let priceScores = [];
        data.items.forEach((item) => {
          const p = data.prices[`${item.id}::${s.id}`];
          const best = bestPriceByItem[item.id];
          if (p !== undefined && best !== undefined && best !== null && p > 0) {
            priceScores.push((best / p) * 100);
          }
        });
        const avgPriceScore =
          priceScores.length > 0
            ? priceScores.reduce((a, b) => a + b, 0) / priceScores.length
            : null;
        const qualityScore = (s.quality / 5) * 100;
        const reliabilityScore = (s.reliability / 5) * 100;

        const composite =
          avgPriceScore === null
            ? null
            : wp * avgPriceScore + wq * qualityScore + wr * reliabilityScore;

        return {
          ...s,
          avgPriceScore,
          qualityScore,
          reliabilityScore,
          composite,
          itemsQuoted: priceScores.length,
        };
      })
      .sort((a, b) => {
        if (a.composite === null) return 1;
        if (b.composite === null) return -1;
        return b.composite - a.composite;
      });
  }, [data.suppliers, data.items, data.prices, data.weights, bestPriceByItem]);

  const hasData = data.suppliers.length > 0 && data.items.length > 0;

  return (
    <div className="min-h-screen w-full bg-[#132019] text-[#EDEAE0] font-sans pb-16">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap');
        .font-display { font-family: 'Oswald', sans-serif; }
        .font-body { font-family: 'Inter', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        .stamp {
          transform: rotate(-6deg);
          border: 3px solid #C9A227;
          color: #C9A227;
          font-family: 'Oswald', sans-serif;
          letter-spacing: 0.12em;
        }
        input[type="range"] {
          -webkit-appearance: none;
          height: 4px;
          border-radius: 2px;
          background: #3A473D;
        }
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #C9A227;
          cursor: pointer;
          margin-top: -5px;
        }
        ::-webkit-scrollbar { height: 8px; width: 8px; }
        ::-webkit-scrollbar-thumb { background: #3A473D; border-radius: 4px; }
      `}</style>

      {/* Header */}
      <div className="border-b border-[#3A473D] px-5 sm:px-8 py-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <div className="font-mono text-[11px] tracking-[0.25em] text-[#C9A227] mb-1">
              KITCHEN PROCUREMENT
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Supplier Ledger
            </h1>
          </div>
          <ChefHat className="w-7 h-7 text-[#C9A227] shrink-0" strokeWidth={1.5} />
        </div>
        <p className="max-w-5xl mx-auto font-body text-sm text-[#A9B3A5] mt-2">
          Log prices per item across suppliers, rate their quality and reliability, and the ledger tells you who wins.
        </p>
      </div>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 mt-6 space-y-8">
        {/* Weights */}
        <section className="bg-[#1C2B23] border border-[#3A473D] rounded-lg p-4 sm:p-5">
          <h2 className="font-display text-sm tracking-wide text-[#C9A227] mb-3">
            WHAT MATTERS MOST
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { key: "price", label: "Price" },
              { key: "quality", label: "Quality" },
              { key: "reliability", label: "Reliability" },
            ].map((w) => (
              <div key={w.key}>
                <div className="flex justify-between text-xs font-body text-[#A9B3A5] mb-1">
                  <span>{w.label}</span>
                  <span className="font-mono">{data.weights[w.key]}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={data.weights[w.key]}
                  onChange={(e) => setWeight(w.key, parseInt(e.target.value, 10))}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Suppliers manager */}
        <section>
          <h2 className="font-display text-sm tracking-wide text-[#C9A227] mb-3">SUPPLIERS</h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {data.suppliers.map((s) => (
              <div
                key={s.id}
                className="bg-[#1C2B23] border border-[#3A473D] rounded-md px-3 py-2 flex flex-col gap-1.5 min-w-[150px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-body text-sm font-medium truncate">{s.name}</span>
                  <button
                    onClick={() => removeSupplier(s.id)}
                    className="text-[#6B7A6D] hover:text-[#D97757] shrink-0"
                    aria-label={`Remove ${s.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <label className="flex items-center justify-between text-[10px] font-mono text-[#A9B3A5]">
                  Quality
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={s.quality}
                    onChange={(e) => updateSupplierRating(s.id, "quality", parseInt(e.target.value, 10))}
                    className="w-20 ml-2"
                  />
                  <span className="w-3 text-right">{s.quality}</span>
                </label>
                <label className="flex items-center justify-between text-[10px] font-mono text-[#A9B3A5]">
                  Reliable
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={s.reliability}
                    onChange={(e) => updateSupplierRating(s.id, "reliability", parseInt(e.target.value, 10))}
                    className="w-20 ml-2"
                  />
                  <span className="w-3 text-right">{s.reliability}</span>
                </label>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={newSupplier}
              onChange={(e) => setNewSupplier(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSupplier()}
              placeholder="Add supplier name"
              className="flex-1 bg-[#1C2B23] border border-[#3A473D] rounded-md px-3 py-2 text-sm font-body placeholder-[#6B7A6D] focus:outline-none focus:border-[#C9A227]"
            />
            <button
              onClick={addSupplier}
              className="bg-[#C9A227] text-[#132019] px-3 rounded-md font-medium flex items-center gap-1 text-sm hover:bg-[#dbb539] transition-colors"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
        </section>

        {/* Items + price grid */}
        <section>
          <h2 className="font-display text-sm tracking-wide text-[#C9A227] mb-3">
            ITEMS &amp; PRICES
          </h2>

          <div className="flex gap-2 mb-3">
            <input
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addItem()}
              placeholder="Add item (e.g. Basmati Rice 25kg)"
              className="flex-1 bg-[#1C2B23] border border-[#3A473D] rounded-md px-3 py-2 text-sm font-body placeholder-[#6B7A6D] focus:outline-none focus:border-[#C9A227]"
            />
            <button
              onClick={addItem}
              className="bg-[#C9A227] text-[#132019] px-3 rounded-md font-medium flex items-center gap-1 text-sm hover:bg-[#dbb539] transition-colors"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>

          {data.items.length === 0 || data.suppliers.length === 0 ? (
            <div className="border border-dashed border-[#3A473D] rounded-md p-6 text-center text-sm font-body text-[#6B7A6D]">
              Add at least one supplier and one item to start pricing.
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#3A473D] rounded-md">
              <table className="min-w-full text-sm font-body">
                <thead>
                  <tr className="bg-[#1C2B23]">
                    <th className="text-left px-3 py-2 font-medium text-[#A9B3A5] sticky left-0 bg-[#1C2B23]">
                      Item
                    </th>
                    {data.suppliers.map((s) => (
                      <th key={s.id} className="px-3 py-2 font-medium text-[#A9B3A5] text-right whitespace-nowrap">
                        {s.name}
                      </th>
                    ))}
                    <th className="w-8"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item, idx) => (
                    <tr
                      key={item.id}
                      className={idx % 2 === 0 ? "bg-[#132019]" : "bg-[#16241C]"}
                    >
                      <td className="px-3 py-2 sticky left-0 bg-inherit font-medium whitespace-nowrap">
                        {item.name}
                      </td>
                      {data.suppliers.map((s) => {
                        const key = `${item.id}::${s.id}`;
                        const val = data.prices[key];
                        const isBest =
                          val !== undefined &&
                          bestPriceByItem[item.id] !== null &&
                          val === bestPriceByItem[item.id];
                        return (
                          <td key={s.id} className="px-2 py-1.5 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={val === undefined ? "" : val}
                              onChange={(e) => setPrice(item.id, s.id, e.target.value)}
                              placeholder="—"
                              className={`w-20 text-right font-mono text-xs rounded px-1.5 py-1 bg-transparent border ${
                                isBest
                                  ? "border-[#C9A227] text-[#C9A227] bg-[#C9A227]/10"
                                  : "border-[#3A473D] text-[#EDEAE0]"
                              } focus:outline-none focus:border-[#C9A227]`}
                            />
                          </td>
                        );
                      })}
                      <td className="px-2">
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-[#6B7A6D] hover:text-[#D97757]"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Results */}
        {hasData && (
          <section>
            <h2 className="font-display text-sm tracking-wide text-[#C9A227] mb-3">RANKING</h2>
            <div className="space-y-2">
              {ranking.map((s, i) => (
                <div
                  key={s.id}
                  className="bg-[#1C2B23] border border-[#3A473D] rounded-md p-3 sm:p-4 flex items-center gap-4"
                >
                  <div className="font-mono text-lg text-[#6B7A6D] w-6 text-center shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="font-display font-medium truncate">{s.name}</span>
                      {i === 0 && s.composite !== null && (
                        <span className="stamp text-[9px] px-1.5 py-0.5 rounded shrink-0">
                          BEST VALUE
                        </span>
                      )}
                    </div>
                    {s.composite === null ? (
                      <div className="text-xs font-body text-[#6B7A6D]">No prices entered yet</div>
                    ) : (
                      <>
                        <div className="w-full h-1.5 bg-[#3A473D] rounded-full overflow-hidden mb-1.5">
                          <div
                            className="h-full bg-[#C9A227] rounded-full"
                            style={{ width: `${clamp(s.composite, 0, 100)}%` }}
                          />
                        </div>
                        <div className="flex gap-3 text-[10px] font-mono text-[#A9B3A5] flex-wrap">
                          <span>Score {s.composite.toFixed(1)}</span>
                          <span>Price idx {s.avgPriceScore.toFixed(0)}</span>
                          <span>Quality {s.quality}/5</span>
                          <span>Reliability {s.reliability}/5</span>
                          <span>{s.itemsQuoted}/{data.items.length} quoted</span>
                        </div>
                      </>
                    )}
                  </div>
                  {i === 0 && s.composite !== null && (
                    <Award className="w-6 h-6 text-[#C9A227] shrink-0" strokeWidth={1.5} />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 mt-6 text-[10px] font-mono text-[#6B7A6D] flex items-center gap-1.5">
        {saveState === "saving" && (
          <>
            <Loader2 className="w-3 h-3 animate-spin" /> saving…
          </>
        )}
        {saveState === "saved" && <>saved to this device</>}
      </div>
    </div>
  );
}
