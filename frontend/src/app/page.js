'use client';

import { useState } from 'react';
import SearchBar from '../components/SearchBar';
import ProcedureCard from '../components/ProcedureCard';
import { GraduationCap } from 'lucide-react';

export default function Home() {
  const [selectedProcedure, setSelectedProcedure] = useState(null);

  const handleResultSelect = (procedure) => {
    setSelectedProcedure(procedure);
  };

  return (
    <main className="min-h-screen bg-gray-50 text-right" dir="rtl">
      <header className="bg-white shadow-sm border-b border-gray-200 py-6 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-3">
          <GraduationCap className="w-10 h-10 text-blue-600" />
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            پورتال راهنمای دانشجویان دانشگاه
          </h1>
        </div>
        <p className="text-center text-gray-500 mt-2 font-medium">
          پاسخ تمام سوالات اداری شما اینجاست! جستجو کنید و مسیر را بیابید.
        </p>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-12">
          <SearchBar onResultSelect={handleResultSelect} />
        </div>

        <div className="transition-all duration-500 ease-in-out">
          {selectedProcedure ? (
            <ProcedureCard procedure={selectedProcedure} />
          ) : (
            <div className="text-center text-gray-400 mt-16 p-8 border-2 border-dashed border-gray-200 rounded-2xl bg-white">
              <p className="text-lg">لطفاً برای شروع، نام رویه مورد نظر خود را (مثلاً: خوابگاه) در کادر بالا جستجو کنید.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
