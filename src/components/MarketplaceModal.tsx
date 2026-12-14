import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import {
  X,
  ShoppingBag,
  Sparkles,
  Search,
  Check,
  Box,
  Palette,
  Music,
  Coins,
  Zap,
} from 'lucide-react';
import { playSoundEffect } from '../services/soundService';
import { useToast } from './ui/Toast';
import { getSpriteById, SVG_SPRITE_LIBRARY } from '../services/svgSpriteLibrary';

interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: any;
  category: 'hero' | 'creature' | 'vehicle' | 'item';
  spriteId: string;
}

const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'shop_dragon',
    name: 'Friendly Dragon Pack',
    description: 'Crisp vector dragon character ready for RPG and adventure games.',
    price: 50,
    icon: Sparkles,
    category: 'creature',
    spriteId: 'dragon',
  },
  {
    id: 'shop_knight',
    name: 'Pixel Knight Hero',
    description: 'Armored hero sprite with shield for dungeon and castle quests.',
    price: 40,
    icon: Box,
    category: 'hero',
    spriteId: 'knight',
  },
  {
    id: 'shop_wizard',
    name: 'Code Wizard Avatar',
    description: 'Magic spellcaster sprite for puzzle and fantasy worlds.',
    price: 45,
    icon: Zap,
    category: 'hero',
    spriteId: 'wizard',
  },
  {
    id: 'shop_racecar',
    name: 'Turbo Racer Vehicle',
    description: 'High-speed vector race car for track and obstacle games.',
    price: 35,
    icon: Palette,
    category: 'vehicle',
    spriteId: 'race-car',
  },
  {
    id: 'shop_sub',
    name: 'Ocean Explorer Sub',
    description: 'Deep-sea submarine sprite for underwater adventures.',
    price: 35,
    icon: Music,
    category: 'vehicle',
    spriteId: 'submarine',
  },
  {
    id: 'shop_gem',
    name: 'Crystal Treasure Pack',
    description: 'Glowing crystal gem collectible for bonus levels and rewards.',
    price: 20,
    icon: Sparkles,
    category: 'item',
    spriteId: 'gem',
  },
];

const OWNED_STORAGE_KEY = 'kidcode_owned_shop_items';

const MarketplaceModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const userProfile = useStore((s) => s.userProfile);
  const spendCoins = useStore((s) => s.spendCoins);
  const addAsset = useStore((s) => s.addAsset);
  const updateSpriteState = useStore((s) => s.updateSpriteState);
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'hero' | 'creature' | 'vehicle' | 'item'>('all');
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [ownedIds, setOwnedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(OWNED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const applySpriteAsset = (item: ShopItem) => {
    const sprite = getSpriteById(item.spriteId) || SVG_SPRITE_LIBRARY[0];
    if (!sprite) return;
    updateSpriteState({ texture: sprite.dataUri, frames: [], currentAnimation: null, emoji: '' });
    playSoundEffect('powerup');
    toast('success', `Equipped ${item.name} onto your stage!`);
    onClose();
  };

  const handleBuy = (item: ShopItem) => {
    if (ownedIds.includes(item.id)) {
      applySpriteAsset(item);
      return;
    }
    const sprite = getSpriteById(item.spriteId) || SVG_SPRITE_LIBRARY[0];
    setBuyingId(item.id);
    setTimeout(() => {
      if (spendCoins(item.price)) {
        playSoundEffect('powerup');
        const nextOwned = [...ownedIds, item.id];
        setOwnedIds(nextOwned);
        try {
          localStorage.setItem(OWNED_STORAGE_KEY, JSON.stringify(nextOwned));
        } catch {
          // ignore storage limits
        }
        addAsset({
          name: item.name,
          type: 'image',
          url: sprite.dataUri,
        });
        updateSpriteState({ texture: sprite.dataUri, frames: [], currentAnimation: null, emoji: '' });
        toast('success', `Unlocked and equipped ${item.name}!`);
      } else {
        playSoundEffect('hurt');
        toast('warning', 'Not enough KidCoins yet. Complete challenges or build projects to earn more!');
      }
      setBuyingId(null);
    }, 250);
  };

  const filtered = SHOP_ITEMS.filter((i) => {
    const matchSearch =
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.description.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || i.category === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div
      className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="KidCode Asset Shop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border-2 border-amber-400 overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-amber-400 text-slate-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShoppingBag size={28} />
            <div>
              <h2 className="text-2xl font-black tracking-tight">KidCode Sprite Shop</h2>
              <p className="text-xs font-bold opacity-80 uppercase tracking-wider">
                Unlock crisp SVG sprites with earned KidCoins (no real money)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-1.5 bg-white/50 rounded-full font-black text-sm">
              <Coins size={18} className="text-amber-700" />
              <span>{userProfile?.coins ?? 0}</span>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-black/10 rounded-full transition-colors"
              aria-label="Close sprite shop"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vector sprites..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className="flex gap-1.5 p-1 bg-white border border-slate-200 rounded-xl overflow-x-auto">
            {(['all', 'hero', 'creature', 'vehicle', 'item'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3.5 py-1.5 rounded-lg font-bold text-xs uppercase transition-colors ${
                  filter === f ? 'bg-amber-400 text-slate-900 shadow-sm' : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Shop Grid */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-slate-50">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => {
              const sprite = getSpriteById(item.spriteId);
              const isOwned = ownedIds.includes(item.id);
              const canAfford = (userProfile?.coins ?? 0) >= item.price;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-sm hover:shadow-md hover:border-amber-300 transition-all"
                >
                  <div>
                    <div className="h-32 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center mb-4">
                      {sprite ? (
                        <img src={sprite.dataUri} alt={item.name} className="w-20 h-20 object-contain" />
                      ) : (
                        <Box size={40} className="text-slate-400" />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-bold text-slate-900">{item.name}</h3>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mb-4 leading-relaxed">{item.description}</p>
                  </div>

                  <button
                    onClick={() => handleBuy(item)}
                    disabled={buyingId === item.id || (!isOwned && !canAfford)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                      isOwned
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : canAfford
                          ? 'bg-amber-400 hover:bg-amber-500 text-slate-900'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {buyingId === item.id ? (
                      'Unlocking...'
                    ) : isOwned ? (
                      <>
                        <Check size={14} /> Owned - Equip Sprite
                      </>
                    ) : (
                      <>
                        <Coins size={14} /> Unlock for {item.price} Coins
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-white border-t border-slate-200 text-center text-xs text-slate-500">
          KidCoins are earned by coding and completing challenges. No real-money purchases are made here.
        </div>
      </div>
    </div>
  );
};

export default MarketplaceModal;
