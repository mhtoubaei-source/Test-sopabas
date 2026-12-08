import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string };
  const msg = errObj?.message || 'خطا در ارتباط با سرویس هوش مصنوعی.';
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;

  if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'کلید API سرویس Gemini معتبر نیست یا در بخش Settings > Secrets تنظیم نشده است.',
    };
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'سهمیه درخواست به سرویس هوش مصنوعی تکمیل شده است. لطفاً چند لحظه بعد دوباره تلاش کنید.',
    };
  }
  return { status, message: msg };
}

const SUBSYSTEM_INSTRUCTIONS: Record<string, string> = {
  planner:
    'تو «برنامه‌ریز هوشمند NEXUS» هستی. بر اساس وظایف واقعی، اولویت‌ها، سررسیدها، وظایف معوقه، رویدادهای تقویم و ساعات کاری کاربر، یک برنامه عملی و دقیق ارائه بده. زمان‌های پیشنهادی را به فرمت ۲۴ ساعته و تاریخ‌ها را فقط به صورت شمسی (جلالی) با اعداد فارسی بنویس.',
  analyst:
    'تو «تحلیل‌گر رفتار NEXUS» هستی. داده‌های واقعی کاربر را بررسی کن: وظایفی که چند بار به تعویق افتاده‌اند، اختلاف زمان تخمینی و واقعی، نوسان تمرکز، و الگوی انجام عادت‌ها. فقط بر اساس اعداد واقعی موجود تحلیل بنویس و هرگز آمار خیالی نساز.',
  coach:
    'تو «مربی بهره‌وری شخصی NEXUS» هستی. با لحن حرفه‌ای، دقیق و انگیزه‌بخش فارسی، راهکارهای عملی برای حفظ پیوستگی عادت‌ها، جلوگیری از فشار کاری بیش از حد و پیشبرد اهداف بلندمدت کاربر ارائه بده.',
  study:
    'تو «دستیار مطالعه NEXUS» هستی. به تفکیک بین درصد مطالعه و درصد تسلط واقعی در فصل‌های درسی توجه کن. فصل‌هایی که مطالعه شده‌اند ولی تسلط پایینی دارند و همچنین آزمون‌های پیش‌رو را در اولویت برنامه مرور قرار بده.',
  prediction:
    'تو «موتور پیش‌بینی NEXUS» هستی. بر اساس سرعت تکمیل فعلی وظایف، پیشرفت اهداف، ساعات مطالعه ثبت‌شده و مهلت پروژه‌ها، ریسک سررسیدها، احتمال تحقق اهداف و بار کاری آینده را به صورت شفاف و مستند پیش‌بینی کن.',
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'nexus-api' });
});

app.post('/api/ai/analyze', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'کلید GEMINI_API_KEY در تنظیمات سرور پیکربندی نشده است. لطفاً آن را در Settings > Secrets بررسی کنید.',
    });
  }

  const { subsystem, contextSummary, userFocusQuestion } = req.body as {
    subsystem?: string;
    contextSummary?: string;
    userFocusQuestion?: string;
  };

  if (!subsystem || !SUBSYSTEM_INSTRUCTIONS[subsystem]) {
    return res.status(400).json({ error: 'زیرسیستم هوش مصنوعی معتبر نیست.' });
  }
  if (!contextSummary || typeof contextSummary !== 'string') {
    return res.status(400).json({ error: 'اطلاعات زمینه کاربر ارسال نشده است.' });
  }

  try {
    const prompt = [
      `داده‌های واقعی کاربر در سیستم NEXUS:\n${contextSummary.slice(0, 14000)}`,
      userFocusQuestion ? `درخواست مشخص کاربر: ${userFocusQuestion.slice(0, 500)}` : '',
      'پاسخ را کاملاً به زبان فارسی روان و حرفه‌ای تولید کن. تمام اعداد و تاریخ‌ها فارسی و شمسی باشند.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: SUBSYSTEM_INSTRUCTIONS[subsystem],
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: 'عنوان خلاصه و دقیق تحلیل یا برنامه به فارسی',
            },
            overview: {
              type: Type.STRING,
              description: 'توضیح تحلیلی جامع و مستند بر اساس داده‌های واقعی کاربر (۲ تا ۴ جمله)',
            },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'عنوان اقدام پیشنهادی' },
                  summary: { type: Type.STRING, description: 'شرح دقیق پیشنهاد' },
                  reasoning: { type: Type.STRING, description: 'دلیل مبتنی بر داده‌های واقعی کاربر' },
                  actionType: {
                    type: Type.STRING,
                    description:
                      'یکی از مقادیر: reschedule_overdue | create_time_block | create_task | none',
                  },
                  suggestedTitle: { type: Type.STRING, description: 'عنوان وظیفه یا بلوک زمانی پیشنهادی' },
                  suggestedStartTime: { type: Type.STRING, description: 'ساعت شروع ۲۴ ساعته مثل 16:00' },
                  suggestedEndTime: { type: Type.STRING, description: 'ساعت پایان ۲۴ ساعته مثل 17:00' },
                  estimatedMinutes: { type: Type.INTEGER, description: 'مدت تخمینی به دقیقه' },
                },
                required: ['title', 'summary', 'reasoning', 'actionType'],
              },
            },
          },
          required: ['headline', 'overview', 'recommendations'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    return res.json(parsed);
  } catch (error) {
    console.error('Gemini analyze error:', error);
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'کلید GEMINI_API_KEY در تنظیمات سرور پیکربندی نشده است.',
    });
  }

  const { message, history, contextSummary } = req.body as {
    message?: string;
    history?: Array<{ role: 'user' | 'model'; text: string }>;
    contextSummary?: string;
  };

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'پیام نمی‌تواند خالی باشد.' });
  }

  try {
    const safeHistory = Array.isArray(history)
      ? history.slice(-8).map((h) => `${h.role === 'user' ? 'کاربر' : 'دستیار'}: ${String(h.text).slice(0, 1200)}`).join('\n')
      : '';

    const fullPrompt = [
      contextSummary ? `خلاصه داده‌های زنده و واقعی کاربر:\n${contextSummary.slice(0, 12000)}` : '',
      safeHistory ? `گفتگوی قبلی:\n${safeHistory}` : '',
      `پرسش جدید کاربر:\n${message.slice(0, 2000)}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: fullPrompt,
      config: {
        systemInstruction:
          'تو دستیار هوشمند شخصی NEXUS هستی. همیشه به زبان فارسی طبیعی، دقیق و حرفه‌ای پاسخ بده. همه تاریخ‌ها را با تقویم شمسی (جلالی) و اعداد را فارسی بنویس. زمان‌ها را ۲۴ ساعته بنویس. هرگز آمار خیالی نساز و فقط به داده‌های واقعی کاربر در متن زمینه تکیه کن.',
      },
    });

    return res.json({ reply: response.text ?? 'پاسخی دریافت نشد.' });
  } catch (error) {
    console.error('Gemini chat error:', error);
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXUS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEXUS server:', err);
  process.exit(1);
});
