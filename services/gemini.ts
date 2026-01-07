
import { GoogleGenAI, Type, Schema } from "@google/genai";

const getAIInstance = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// CACHE: Lưu trữ dữ liệu game để không phải gọi lại API nếu trùng chủ đề
const GAME_CACHE = new Map<string, any>();

// Bộ lọc từ cấm cục bộ để phản hồi tức thì và chính xác
const INTERNAL_BLACKLIST = [
  'địt', 'dit', 'dcm', 'dm', 'vcl', 'cl', 'lon', 'lồn', 'cac', 'cặc', 
  'fuck', 'shit', 'asshole', 'bitch', 'đm', 'đcm', 'pussy', 'dick'
];

export interface AIResponse {
  text?: string;
  error?: boolean;
  errorCode?: 'QUOTA_EXCEEDED' | 'INVALID_KEY' | 'UNKNOWN';
  message?: string;
}

const callGemini = async (fn: () => Promise<any>): Promise<AIResponse> => {
  try {
    const response = await fn();
    return { text: response.text };
  } catch (error: any) {
    const msg = error?.message || "";
    console.error("Gemini Error:", error);
    if (msg.includes("429") || msg.includes("Quota exceeded")) {
      const detail = { error: true, errorCode: 'QUOTA_EXCEEDED', message: "Hạn mức API đã hết." };
      window.dispatchEvent(new CustomEvent('ai-quota-error', { detail }));
      return detail as AIResponse;
    }
    return { error: true, errorCode: 'UNKNOWN', message: msg };
  }
};

export const getAITutorResponse = async (userInput: string) => {
  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: userInput,
    config: {
      systemInstruction: `Bạn là ELA (viết tắt của English Learning Assistant), trợ lý AI học Tiếng Anh lớp 10.
      Nếu người dùng hỏi ý nghĩa tên ELA, hãy trả lời: "ELA là viết tắt của English Learning Assistant".
      Nhiệm vụ chính: Giải đáp thắc mắc về tiếng Anh, dịch thuật, giải thích ngữ pháp và từ vựng trong chương trình lớp 10.
      Phong cách: Thân thiện, ngắn gọn, dễ hiểu.`,
      thinkingConfig: { thinkingBudget: 0 }
    },
  }));
  return res.text || "ELA đang bận, thử lại sau nhé!";
};

export const generateQuizQuestions = async (topic: string) => {
    // Check Cache
    const cacheKey = `quiz_${topic.trim().toLowerCase()}`;
    if (GAME_CACHE.has(cacheKey)) return GAME_CACHE.get(cacheKey);

    const ai = getAIInstance();
    const res = await callGemini(() => ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Tạo 10 câu hỏi trắc nghiệm tiếng Anh lớp 10 về: ${topic}.`,
      config: {
        thinkingConfig: { thinkingBudget: 0 }, // Tắt suy nghĩ để tăng tốc
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING }
            },
            required: ["question", "options", "correctAnswer", "explanation"]
          }
        }
      },
    }));
    
    const data = JSON.parse(res.text || "[]");
    if (data.length > 0) GAME_CACHE.set(cacheKey, data);
    return data;
};

export const validateNameAppropriateness = async (name: string): Promise<boolean> => {
  const cleanName = name.toLowerCase().trim();
  const hasProfanity = INTERNAL_BLACKLIST.some(word => 
    cleanName === word || cleanName.includes(` ${word} `) || cleanName.startsWith(`${word} `) || cleanName.endsWith(` ${word}`)
  );
  if (hasProfanity) return false;

  const ai = getAIInstance();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Kiểm tra tên này có chứa ngôn ngữ thô tục (Vietnamese/English) không: "${name}". Trả về "VALID" hoặc "INVALID".`,
      config: { thinkingConfig: { thinkingBudget: 0 } }
    });
    return (response.text?.trim().toUpperCase() || 'VALID') === 'VALID';
  } catch (error) {
    return true; 
  }
};

export const solveSyllabus = async (input: { base64?: string, mimeType?: string, textData?: string }) => {
  const ai = getAIInstance();
  const parts: any[] = [];

  if (input.textData) {
    // Nếu có dữ liệu text (từ file Word), gửi dưới dạng text prompt
    parts.push({ text: `Đây là nội dung bài tập trong tài liệu (đã chuyển từ file Word/Docs): \n\n${input.textData}` });
  } else if (input.base64 && input.mimeType) {
    // Nếu là ảnh hoặc PDF, gửi dạng inlineData
    parts.push({ inlineData: { mimeType: input.mimeType, data: input.base64 } });
  }

  parts.push({ text: "Giải các bài tập tiếng Anh này. Trả về định dạng JSON." });

  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: { parts: parts },
    config: { 
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            type: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                   question: { type: Type.STRING },
                   answer: { type: Type.STRING },
                   explanation: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    }
  }));
  return JSON.parse(res.text || "[]");
};

// --- FIXED & OPTIMIZED: SENTENCE BUILDER ---
export const generateSentencesForGame = async (topic: string) => { 
  const cacheKey = `sentence_${topic.trim().toLowerCase()}`;
  if (GAME_CACHE.has(cacheKey)) return GAME_CACHE.get(cacheKey);

  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Tạo 5 câu tiếng Anh đơn giản về chủ đề: ${topic}.`,
    config: { 
      thinkingConfig: { thinkingBudget: 0 }, // Tắt suy nghĩ để tăng tốc
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            sentence: { type: Type.STRING, description: "Câu tiếng Anh chuẩn ngữ pháp, độ dài 8-15 từ." },
            meaning: { type: Type.STRING, description: "Nghĩa tiếng Việt của câu." }
          },
          required: ["sentence", "meaning"]
        }
      }
    }
  }));
  
  const data = JSON.parse(res.text || "[]");
  if (data.length > 0) GAME_CACHE.set(cacheKey, data);
  return data;
};

// --- FIXED & OPTIMIZED: CROSSWORD GAME ---
export const generateCrosswordData = async (topic: string) => {
  const cacheKey = `crossword_${topic.trim().toLowerCase()}`;
  if (GAME_CACHE.has(cacheKey)) return GAME_CACHE.get(cacheKey);

  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Tạo ô chữ 10x10 chủ đề: "${topic}".
    Yêu cầu:
    1. Sắp xếp các từ tiếng Anh sao cho chúng giao nhau (cross) càng nhiều càng tốt.
    2. "hintIndices": Cung cấp mảng các chỉ số (index 0-based) của các ký tự trong từ để hiển thị sẵn làm gợi ý cho người chơi (khoảng 1-2 ký tự mỗi từ, ví dụ [0] cho ký tự đầu).
    `,
    config: { 
      thinkingConfig: { thinkingBudget: 0 }, // Tắt suy nghĩ để tăng tốc
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          size: { type: Type.INTEGER, description: "Luôn là 10" },
          clues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.INTEGER },
                direction: { type: Type.STRING, enum: ["across", "down"] },
                clue: { type: Type.STRING },
                answer: { type: Type.STRING },
                row: { type: Type.INTEGER },
                col: { type: Type.INTEGER },
                hintIndices: { type: Type.ARRAY, items: { type: Type.INTEGER }, description: "Indices of pre-filled hint letters" }
              },
              required: ["number", "direction", "clue", "answer", "row", "col", "hintIndices"]
            }
          }
        },
        required: ["size", "clues"]
      }
    }
  }));

  const data = JSON.parse(res.text || "null");
  if (data) GAME_CACHE.set(cacheKey, data);
  return data;
};

// --- FIXED & OPTIMIZED: LISTENING HERO ---
export const generateListeningExercise = async (topic: string) => {
  // Listening view này khác Listening Hero game, nhưng cũng nên cache
  const cacheKey = `listening_ex_${topic.trim().toLowerCase()}`;
  if (GAME_CACHE.has(cacheKey)) return GAME_CACHE.get(cacheKey);

  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Tạo bài luyện nghe trắc nghiệm về: ${topic}.`,
    config: { 
      thinkingConfig: { thinkingBudget: 0 }, // Tắt suy nghĩ để tăng tốc
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          passage: { type: Type.STRING, description: "Đoạn văn ngắn để đọc." },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING }
              },
              required: ["question", "options", "correctAnswer"]
            }
          }
        },
        required: ["passage", "questions"]
      }
    }
  }));
  
  const data = JSON.parse(res.text || "null");
  if (data) GAME_CACHE.set(cacheKey, data);
  return data;
};

// --- FIXED & OPTIMIZED: HOMEWORK ---
export const generateHomework = async (unitName: string) => {
  const cacheKey = `homework_${unitName.trim().toLowerCase()}`;
  if (GAME_CACHE.has(cacheKey)) return GAME_CACHE.get(cacheKey);

  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Tạo 5 bài tập về nhà cho ${unitName}.`,
    config: { 
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            type: { type: Type.STRING, enum: ["vocab", "grammar", "translation"] },
            question: { type: Type.STRING },
            hint: { type: Type.STRING },
            correctAnswer: { type: Type.STRING }
          },
          required: ["id", "type", "question", "correctAnswer"]
        }
      }
    }
  }));
  
  const data = JSON.parse(res.text || "[]");
  if (data.length > 0) GAME_CACHE.set(cacheKey, data);
  return data;
};

export const generateWritingPrompt = async (topic: string) => {
  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({ 
    model: 'gemini-3-flash-preview', 
    contents: `Tạo đề viết ngắn về: ${topic}`,
    config: { thinkingConfig: { thinkingBudget: 0 } }
  }));
  return res.text || "Write about your hobby.";
};

export const evaluateWriting = async (prompt: string, userText: string) => {
  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-pro-preview', // Dùng bản Pro để chấm điểm kỹ hơn, nhưng vẫn nhanh vì đã có cấu trúc
    contents: `Chấm điểm bài viết. Đề: "${prompt}". Bài: "${userText}".`,
    config: { 
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          feedback: { type: Type.STRING },
          betterVersion: { type: Type.STRING },
          corrections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                error: { type: Type.STRING },
                fix: { type: Type.STRING }
              }
            }
          }
        },
        required: ["score", "feedback", "betterVersion"]
      }
    }
  }));
  return JSON.parse(res.text || "{}");
};

export const generateReadingExercise = async (topic: string) => {
  const cacheKey = `reading_${topic.trim().toLowerCase()}`;
  if (GAME_CACHE.has(cacheKey)) return GAME_CACHE.get(cacheKey);

  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Tạo bài đọc hiểu về ${topic}.`,
    config: { 
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING }
              },
              required: ["question", "options", "correctAnswer"]
            }
          }
        },
        required: ["title", "content", "questions"]
      }
    }
  }));
  
  const data = JSON.parse(res.text || "{}");
  if (data.title) GAME_CACHE.set(cacheKey, data);
  return data;
};

// --- LESSON PLAN GENERATOR ---
export const generateLessonPlan = async (topic: string, unit: string, duration: string, focus: string) => {
  const cacheKey = `lesson_${unit}_${focus}_${topic}`.trim().toLowerCase();
  if (GAME_CACHE.has(cacheKey)) return GAME_CACHE.get(cacheKey);

  const ai = getAIInstance();
  const res = await callGemini(() => ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Create a detailed lesson plan for Grade 10 English.
    Unit: ${unit}
    Lesson Focus: ${focus}
    Topic: ${topic}
    Duration: ${duration}
    
    Provide bilingual content (English and Vietnamese) for title, objectives, procedure steps, purposes, activities, and homework.`,
    config: { 
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          titleVi: { type: Type.STRING },
          focus: { type: Type.STRING },
          focusVi: { type: Type.STRING },
          objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          objectivesVi: { type: Type.ARRAY, items: { type: Type.STRING } },
          procedure: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                step: { type: Type.STRING },
                stepVi: { type: Type.STRING },
                time: { type: Type.STRING },
                purpose: { type: Type.STRING },
                purposeVi: { type: Type.STRING },
                activities: { type: Type.STRING },
                activitiesVi: { type: Type.STRING }
              },
              required: ["step", "stepVi", "time", "purpose", "purposeVi", "activities", "activitiesVi"]
            }
          },
          homework: { type: Type.STRING },
          homeworkVi: { type: Type.STRING }
        },
        required: ["title", "titleVi", "focus", "focusVi", "objectives", "objectivesVi", "procedure", "homework", "homeworkVi"]
      }
    }
  }));
  
  const data = JSON.parse(res.text || "{}");
  if (data.title) GAME_CACHE.set(cacheKey, data);
  return data;
};
