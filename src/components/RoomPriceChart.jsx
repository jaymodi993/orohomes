'use client';

import { Users, Snowflake, Fan, BedDouble, Shield, Check } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { FALLBACK_PG_IMAGE } from '@/lib/constants';

export default function RoomPriceChart({ rooms = [], selectedRoomTitle = '', onSelectRoom }) {
  if (!rooms || rooms.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
        Room-wise price chart will be updated shortly by the PG owner.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {rooms.map((room) => {
        const isSelected = selectedRoomTitle === room.title;
        return (
          <div
            key={room.id || room.title}
            className={`flex flex-col sm:flex-row gap-4 rounded-2xl border p-3.5 transition-all bg-white ${
              isSelected
                ? 'border-[#0d9488] ring-2 ring-[#0d9488]/20 shadow-md'
                : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
            }`}
          >
            {/* Room Photo */}
            <div className="sm:w-44 h-36 sm:h-32 shrink-0 rounded-xl overflow-hidden bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={room.photo_url || FALLBACK_PG_IMAGE}
                alt={room.title}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Details */}
            <div className="flex-1 flex flex-col justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="font-bold text-base text-[#0f2942]">{room.title}</h4>
                  <div className="text-right">
                    <span className="text-xl font-extrabold text-[#0f2942]">
                      {formatINR(room.monthly_rent)}
                    </span>
                    <span className="text-xs text-slate-500 font-medium"> / month</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    {room.sharing_count === 1 ? 'Private Room' : `${room.sharing_count}-Sharing`}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                      room.is_ac
                        ? 'bg-sky-50 text-sky-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {room.is_ac ? (
                      <Snowflake className="w-3.5 h-3.5" />
                    ) : (
                      <Fan className="w-3.5 h-3.5" />
                    )}
                    {room.is_ac ? 'AC Room' : 'Non-AC'}
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-medium">
                    <Shield className="w-3.5 h-3.5" />
                    Deposit: {formatINR(room.security_deposit)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    Number(room.available_beds) > 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  <BedDouble className="w-4 h-4" />
                  {Number(room.available_beds) > 0
                    ? `${room.available_beds} bed${room.available_beds === 1 ? '' : 's'} available`
                    : 'Currently full (Join waitlist)'}
                </span>

                {onSelectRoom && (
                  <button
                    type="button"
                    onClick={() => onSelectRoom(room.title)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#0d9488] text-white'
                        : 'bg-[#0f2942] text-white hover:bg-[#0d9488]'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    {isSelected ? 'Selected for Inquiry' : 'Inquire This Room'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
