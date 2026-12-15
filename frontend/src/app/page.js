import SearchBar from '@/components/SearchBar';
import { GraduationCap } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200 py-8 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-3">
          <GraduationCap className="w-10 h-10 text-blue-600 shrink-0" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            پورتال راهنمای دانشجویان دانشگاه
          </h1>
        </div>
        <p className="text-center text-gray-500 mt-2 text-sm sm:text-base font-medium">
          پاسخ تمام سوالات اداری شما اینجاست! جستجو کنید و مسیر دقیق مراجعه را بیابید.
        </p>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-10">
          <SearchBar />
        </div>

        <div className="text-center text-gray-500 mt-10 p-6 sm:p-8 border-2 border-dashed border-gray-200 rounded-2xl bg-white max-w-2xl mx-auto">
          <p className="text-base sm:text-lg font-medium text-gray-700">
            برای مشاهده مدارک لازم و مراحل مراجعه، نام رویه را در کادر بالا جستجو کنید.
          </p>
          <p className="text-xs sm:text-sm text-gray-400 mt-2">
            پیشنهاد برای شروع: «خوابگاه» یا «تسویه» را جستجو کرده و روی نتیجه کلیک کنید.
          </p>
        </div>
      </div>
    </main>
  );
}