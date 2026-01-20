
import React, { useState, useEffect } from 'react';
import { Camera } from './components/Camera';
import { Person, RecognitionResult, AppMode } from './types';
import { identifyPerson } from './services/geminiService';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('home');
  const [people, setPeople] = useState<Person[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<{ result: RecognitionResult, person?: Person } | null>(null);

  // New Person Form State
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('face_db');
    if (saved) setPeople(JSON.parse(saved));
  }, []);

  const saveToDb = (updated: Person[]) => {
    setPeople(updated);
    localStorage.setItem('face_db', JSON.stringify(updated));
  };

  const handleIdentify = async (base64: string) => {
    setIsProcessing(true);
    setLastResult(null);
    try {
      const result = await identifyPerson(base64, people);
      const matchedPerson = result.matchFound ? people.find(p => p.id === result.personId) : undefined;
      setLastResult({ result, person: matchedPerson });
    } catch (error) {
      alert("خطا در شناسایی");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddPerson = () => {
    if (!newName || !newImage) {
      alert("لطفا نام و تصویر را وارد کنید.");
      return;
    }
    const newPerson: Person = {
      id: crypto.randomUUID(),
      name: newName,
      description: newDesc,
      imageData: newImage,
      createdAt: Date.now(),
    };
    saveToDb([...people, newPerson]);
    setNewName('');
    setNewDesc('');
    setNewImage(null);
    setMode('database');
  };

  const deletePerson = (id: string) => {
    if (confirm("آیا از حذف این فرد مطمئن هستید؟")) {
      saveToDb(people.filter(p => p.id !== id));
    }
  };

  return (
    <div className="min-h-screen pb-24 bg-gray-50 flex flex-col max-w-lg mx-auto shadow-xl">
      {/* Header */}
      <header className="bg-blue-600 text-white p-6 rounded-b-3xl shadow-lg">
        <h1 className="text-2xl font-bold">FaceID Pro</h1>
        <p className="text-blue-100 text-sm mt-1">سامانه هوشمند شناسایی چهره</p>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4">
        {mode === 'home' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h2 className="text-xl font-bold mb-2">خوش آمدید</h2>
              <p className="text-gray-600 leading-relaxed">
                این سیستم با استفاده از هوش مصنوعی قادر به شناسایی افراد است، حتی اگر از ماسک یا عینک استفاده کرده باشند.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 text-center">
                <div className="text-3xl font-bold text-blue-600">{people.length}</div>
                <div className="text-xs text-blue-800 font-medium">افراد ثبت شده</div>
              </div>
              <button 
                onClick={() => setMode('add')}
                className="bg-green-50 p-4 rounded-2xl border border-green-100 text-center flex flex-col items-center justify-center hover:bg-green-100 transition-colors"
              >
                <div className="text-2xl text-green-600">+</div>
                <div className="text-xs text-green-800 font-medium">افزودن فرد جدید</div>
              </button>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                </div>
                <div>
                    <h3 className="font-bold">تشخیص سریع</h3>
                    <p className="text-xs text-gray-500">آماده برای اسکن چهره در کسری از ثانیه</p>
                </div>
            </div>
          </div>
        )}

        {mode === 'scanner' && (
          <div className="space-y-4 animate-fadeIn">
            <Camera onCapture={handleIdentify} isProcessing={isProcessing} />
            
            {lastResult && (
              <div className={`p-6 rounded-2xl border-2 transition-all ${lastResult.result.matchFound ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                {lastResult.result.matchFound ? (
                  <div className="flex gap-4">
                    <img src={lastResult.person?.imageData} className="w-20 h-20 rounded-xl object-cover border-2 border-white shadow-sm" alt="matched" />
                    <div>
                      <h3 className="text-lg font-bold text-green-900">{lastResult.person?.name}</h3>
                      <p className="text-sm text-green-700">{lastResult.person?.description}</p>
                      <div className="mt-2 inline-block px-2 py-1 bg-green-200 text-green-800 text-[10px] rounded-full font-bold">
                         دقت: {Math.round(lastResult.result.confidence * 100)}%
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-red-800 font-bold">شخص شناسایی نشد</p>
                    <p className="text-xs text-red-600 mt-1">{lastResult.result.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {mode === 'database' && (
          <div className="space-y-4 animate-fadeIn">
            <h2 className="text-xl font-bold flex justify-between items-center">
              <span>بانک اطلاعاتی</span>
              <span className="text-sm font-normal text-gray-500">{people.length} نفر</span>
            </h2>
            {people.length === 0 ? (
              <div className="text-center py-20 text-gray-400">بانک اطلاعاتی خالی است.</div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {people.map(person => (
                  <div key={person.id} className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={person.imageData} className="w-14 h-14 rounded-xl object-cover" alt={person.name} />
                      <div>
                        <div className="font-bold">{person.name}</div>
                        <div className="text-xs text-gray-500 truncate max-w-[150px]">{person.description}</div>
                      </div>
                    </div>
                    <button onClick={() => deletePerson(person.id)} className="p-2 text-red-400 hover:text-red-600">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'add' && (
          <div className="space-y-6 animate-fadeIn">
            <h2 className="text-xl font-bold">افزودن فرد جدید</h2>
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-4">
                {newImage ? (
                  <div className="relative">
                    <img src={newImage} className="w-48 h-48 rounded-3xl object-cover shadow-lg border-4 border-white" alt="new" />
                    <button onClick={() => setNewImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-2 shadow-md">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                  </div>
                ) : (
                  <div className="w-full">
                    <Camera onCapture={setNewImage} />
                    <p className="text-center text-xs text-gray-500 mt-2">عکسی واضح از چهره فرد بگیرید</p>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <input 
                  type="text" 
                  placeholder="نام و نام خانوادگی" 
                  className="w-full p-4 rounded-2xl border-2 border-gray-100 focus:border-blue-500 focus:outline-none transition-all"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <textarea 
                  placeholder="مشخصات و توضیحات (سمت، کد پرسنلی و ...)" 
                  className="w-full p-4 rounded-2xl border-2 border-gray-100 focus:border-blue-500 focus:outline-none transition-all h-24"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
                <button 
                  onClick={handleAddPerson}
                  className="w-full bg-blue-600 text-white p-4 rounded-2xl font-bold text-lg shadow-lg active:scale-95 transition-all"
                >
                  ذخیره در بانک اطلاعاتی
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-100 max-w-lg mx-auto p-4 flex justify-around items-center rounded-t-3xl shadow-2xl">
        <NavButton icon="home" label="خانه" active={mode === 'home'} onClick={() => setMode('home')} />
        <NavButton icon="scan" label="اسکنر" active={mode === 'scanner'} onClick={() => setMode('scanner')} />
        <NavButton icon="database" label="لیست" active={mode === 'database'} onClick={() => setMode('database')} />
        <NavButton icon="plus" label="افزودن" active={mode === 'add'} onClick={() => setMode('add')} />
      </nav>
    </div>
  );
};

const NavButton: React.FC<{ icon: string, label: string, active: boolean, onClick: () => void }> = ({ icon, label, active, onClick }) => {
  const getIcon = () => {
    switch(icon) {
      case 'home': return <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />;
      case 'scan': return <path d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />;
      case 'database': return <path d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />;
      case 'plus': return <path d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />;
      default: return null;
    }
  };

  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-blue-600 scale-110' : 'text-gray-400'}`}>
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">{getIcon()}</svg>
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );
};

export default App;
