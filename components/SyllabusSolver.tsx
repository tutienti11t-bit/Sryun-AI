import React, { useState, useRef, useEffect } from 'react';
import { solveSyllabus } from '../services/gemini';
import { SyllabusSection, FileData } from '../types';

interface SyllabusSolverProps {
  savedFile: FileData | null;
  savedResults: SyllabusSection[];
  onUpdate: (file: FileData | null, results: SyllabusSection[]) => void;
}

const SyllabusSolver: React.FC<SyllabusSolverProps> = ({ savedFile, savedResults, onUpdate }) => {
  const [fileData, setFileData] = useState<FileData | null>(savedFile);
  const [results, setResults] = useState<SyllabusSection[]>(savedResults);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state if props change (though usually props drive this component)
  useEffect(() => {
    setFileData(savedFile);
    setResults(savedResults);
  }, [savedFile, savedResults]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Handle Word Documents (.docx)
      if (file.name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const arrayBuffer = event.target?.result as ArrayBuffer;
          if (arrayBuffer && (window as any).mammoth) {
            try {
              const result = await (window as any).mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
              const newData = {
                textContent: result.value, // The generated HTML/Text
                mimeType: file.type,
                name: file.name
              };
              setFileData(newData);
              setResults([]);
              onUpdate(newData, []);
            } catch (error) {
              console.error("Error reading docx", error);
              alert("Không thể đọc file Word này. Vui lòng thử file khác hoặc chuyển sang PDF.");
            }
          }
        };
        reader.readAsArrayBuffer(file);
      } 
      // Handle Image and PDF
      else {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          const newData = {
            base64: base64,
            mimeType: file.type,
            name: file.name
          };
          setFileData(newData);
          setResults([]);
          onUpdate(newData, []);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSolve = async () => {
    if (!fileData) return;
    setLoading(true);
    const data = await solveSyllabus({ 
      base64: fileData.base64, 
      mimeType: fileData.mimeType,
      textData: fileData.textContent
    });
    setResults(data);
    onUpdate(fileData, data);
    setLoading(false);
  };

  const resetState = () => {
    setFileData(null);
    setResults([]);
    onUpdate(null, []);
  };

  const renderFilePreview = () => {
    if (!fileData) return (
      <div className="text-center p-8">
        <div className="w-20 h-20 bg-indigo-600/20 rounded-full flex items-center justify-center text-4xl mb-6 mx-auto group-hover:scale-110 transition-transform text-indigo-400">
          📂
        </div>
        <h3 className="text-xl font-black text-white mb-2">Chạm để tải tài liệu lên</h3>
        <p className="text-slate-500 text-sm font-medium">Hỗ trợ PDF, Ảnh (JPG, PNG) và Word (.docx)</p>
      </div>
    );

    const isImage = fileData.mimeType.startsWith('image/');
    const isWord = fileData.name.endsWith('.docx');

    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 relative group">
        <button 
          onClick={(e) => { e.stopPropagation(); resetState(); }}
          className="absolute top-4 right-4 p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white hover:bg-rose-500 transition-all z-10"
          title="Xóa file"
        >
          ✕
        </button>
        {isImage ? (
          <img src={`data:${fileData.mimeType};base64,${fileData.base64}`} alt="Uploaded preview" className="max-h-[300px] object-contain rounded-2xl shadow-lg mb-4" />
        ) : (
          <div className={`w-24 h-24 rounded-2xl flex items-center justify-center text-5xl mb-4 border ${isWord ? 'bg-blue-600/20 border-blue-500/30 text-blue-400' : 'bg-rose-500/20 border-rose-500/30 text-rose-400'}`}>
             {isWord ? '📝' : fileData.mimeType.includes('pdf') ? '📄' : '📁'}
          </div>
        )}
        <div className="bg-slate-900/80 px-4 py-2 rounded-xl border border-white/10 text-center">
          <p className="text-white font-bold text-sm truncate max-w-[200px]">{fileData.name}</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Ready to analyze</p>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn pb-32">
      {/* Header */}
      <div className="glass p-10 rounded-[3rem] border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/20 blur-[120px] -mr-20 -mt-20"></div>
        <div className="relative z-10">
          <h2 className="text-4xl font-black mb-2 text-white tracking-tight">Gợi ý Đề Cương ⚡</h2>
          <p className="text-slate-400 font-medium max-w-lg">Tải lên đề cương (Word, PDF hoặc Ảnh). ELA sẽ phân tích và đưa ra gợi ý giải thích chi tiết cho bạn!</p>
        </div>
      </div>

      {/* Upload Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div 
            onClick={() => !fileData && fileInputRef.current?.click()}
            className={`glass rounded-[2.5rem] border-2 border-dashed flex flex-col items-center justify-center min-h-[400px] transition-all relative overflow-hidden ${
              fileData ? 'border-indigo-500/50 cursor-default' : 'border-white/10 hover:border-indigo-500 hover:bg-white/5 cursor-pointer group'
            }`}
          >
            {renderFilePreview()}
            
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
              onChange={handleFileUpload} 
            />
            
            {fileData && (
              <div className="absolute bottom-4 right-4 bg-emerald-500/20 backdrop-blur-md px-3 py-1 rounded-lg text-[10px] font-black uppercase text-emerald-400 tracking-widest pointer-events-none border border-emerald-500/30">
                File Loaded
              </div>
            )}
          </div>

          {!fileData && (
            <div className="glass bg-amber-500/5 border border-amber-500/20 p-5 rounded-[2rem] flex items-start gap-4">
              <span className="text-xl">💡</span>
              <p className="text-[11px] text-slate-300 leading-relaxed font-medium pt-1">
                <span className="text-amber-400 font-bold uppercase tracking-wider block mb-1">Khuyên dùng PDF</span> 
                Để AI đọc chính xác nhất, bạn hãy tải lên file <span className="text-white font-bold">PDF</span>. File Word và Ảnh đôi khi có thể bị lỗi định dạng hoặc nhận diện sai chữ.
              </p>
            </div>
          )}

          {fileData && results.length === 0 && (
            <button 
              onClick={handleSolve}
              disabled={loading}
              className={`w-full py-6 rounded-[2rem] font-black uppercase tracking-[0.2em] shadow-xl transition-all flex items-center justify-center gap-3 ${
                loading ? 'bg-indigo-600/80 text-white cursor-wait' :
                'bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95'
              }`}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang phân tích...</span>
                </>
              ) : (
                <>
                  <span>🚀 Xem Gợi Ý</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Results Area */}
        <div className="space-y-6 h-full">
           {loading && (
             <div className="h-full glass rounded-[2.5rem] flex flex-col items-center justify-center p-12 text-center border border-white/10">
               <div className="text-6xl mb-6 animate-bounce">🤖</div>
               <h3 className="text-2xl font-black text-white mb-2">ELA đang suy nghĩ...</h3>
               <p className="text-slate-400 text-sm">Hệ thống đang đọc nội dung file, tìm câu hỏi và soạn lời gợi ý dễ hiểu nhất cho bạn.</p>
               <div className="w-full max-w-[200px] h-1.5 bg-slate-800 rounded-full mt-8 overflow-hidden">
                 <div className="h-full bg-indigo-500 animate-shimmer-sweep w-1/2 rounded-full"></div>
               </div>
             </div>
           )}

           {!loading && results.length === 0 && !fileData && (
             <div className="h-full glass rounded-[2.5rem] flex flex-col items-center justify-center p-12 text-center border border-white/10 opacity-50">
               <div className="text-6xl mb-6 grayscale">📄</div>
               <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Gợi ý sẽ hiện ở đây</p>
             </div>
           )}

           {!loading && results.length > 0 && (
             <div className="space-y-8 animate-fadeIn">
               {results.map((section, idx) => (
                 <div key={idx} className="glass rounded-[2.5rem] border border-white/10 overflow-hidden">
                   <div className="bg-white/5 px-8 py-5 border-b border-white/5 flex items-center gap-4">
                     <span className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white font-black text-sm">{idx + 1}</span>
                     <div>
                       <h3 className="text-lg font-black text-white">{section.title}</h3>
                       <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded-md">{section.type}</span>
                     </div>
                   </div>
                   
                   <div className="p-8 space-y-8">
                     {section.items?.map((item, itemIdx) => (
                       <div key={itemIdx} className="group">
                         <div className="flex gap-4 mb-3">
                           <span className="text-slate-500 font-bold text-sm shrink-0 mt-1">Q{itemIdx + 1}.</span>
                           <p className="text-white font-medium text-lg leading-relaxed">{item.question}</p>
                         </div>
                         
                         <div className="pl-8 space-y-4 border-l-2 border-indigo-500/20 ml-2">
                            <div className="glass bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl inline-block">
                              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block mb-1">Gợi ý đáp án</span>
                              <span className="text-emerald-300 font-black text-xl">{item.answer}</span>
                            </div>
                            
                            <div className="bg-slate-900/50 p-5 rounded-2xl border border-white/5">
                               <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                                 <span className="text-lg">💡</span> Giải thích chi tiết
                               </p>
                               <p className="text-slate-300 text-sm leading-relaxed italic">{item.explanation}</p>
                            </div>
                         </div>
                       </div>
                     ))}
                   </div>
                 </div>
               ))}
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default SyllabusSolver;