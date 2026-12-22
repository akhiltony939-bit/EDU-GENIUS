import { GoogleGenAI } from '@google/genai';

export type AssistantMode =
  | 'ask'
  | 'simple'
  | 'step_by_step'
  | 'summarize'
  | 'practice'
  | 'hint'
  | 'recommend';

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function isGeminiConfigured(): boolean {
  return getGeminiClient() !== null;
}

interface AssistantRequest {
  mode: AssistantMode;
  prompt: string;
  courseTitle?: string;
  topicTitle?: string;
  materialContext?: string;
  weakTopics?: string[];
}

interface AssistantResponse {
  mode: 'live' | 'demo';
  model: string;
  notice?: string;
  reply: string;
  followUpSuggestions: string[];
}

const MODE_INSTRUCTIONS: Record<AssistantMode, string> = {
  ask: 'Answer the student question clearly, accurately, and concisely using structured bullet points where helpful.',
  simple: 'Explain the concept in very simple, beginner-friendly language using an everyday analogy first, then connect it to the technical definition.',
  step_by_step: 'Break down the explanation into clear, numbered sequential steps from foundational intuition to the full mechanism.',
  summarize: 'Provide a concise revision summary with Key Concepts, Core Formulas/Rules, and Exam Takeaways.',
  practice: 'Generate 3 short practice questions with varying difficulty. Do NOT reveal the answers right next to them; place an Answer Hints section at the end.',
  hint: 'Give a thoughtful guiding hint that points the student toward the right reasoning WITHOUT directly revealing the final answer.',
  recommend: 'Recommend 3 specific follow-up topics to revise next, explaining concisely why each builds on the current topic or fixes weak areas.',
};

function buildDemoReply(req: AssistantRequest): AssistantResponse {
  const topic = req.topicTitle || req.courseTitle || 'your selected topic';
  const weakHint =
    req.weakTopics && req.weakTopics.length > 0
      ? ` Based on your quiz history, also prioritize revising: ${req.weakTopics.slice(0, 2).join(', ')}.`
      : '';

  const replies: Record<AssistantMode, string> = {
    ask: `[Demo Mode Response for "${topic}"]\n\nTo study "${req.prompt.slice(0, 120)}" effectively:\n\n1. Start by defining the core abstraction and what problem it solves.\n2. Trace a small concrete example end-to-end (input -> transformation -> output).\n3. Compare it with the closest competing concept (trade-offs in latency, complexity, or reliability).\n4. Test yourself by explaining the diagram from memory.${weakHint}`,
    simple: `[Demo Mode Analogy for "${topic}"]\n\nThink of this concept like a well-organized university mailroom:\n- Every item gets a clear label (header/metadata) before moving.\n- A coordinator decides the best route without needing to read every word inside.\n- If something goes missing, a receipt triggers a resend so nothing is lost.\n\nOnce that intuition clicks, map each part of the analogy back to the technical terms in your lesson notes.`,
    step_by_step: `[Demo Mode Step-by-Step Guide for "${topic}"]\n\nStep 1: Identify the inputs, state, and desired invariant.\nStep 2: Trace the primary control flow or protocol exchange.\nStep 3: Check boundary conditions (failure, contention, empty input, or timeout).\nStep 4: Measure efficiency and verify correctness with a tiny test case.\nStep 5: Summarize the rule in one sentence you can recall under exam pressure.`,
    summarize: `[Demo Mode Revision Summary for "${topic}"]\n\nKey Ideas:\n- Focus on the core definition, architecture layers, and typical exam pitfalls.\n- Connect theory to real system behavior rather than memorizing isolated terms.\n\nQuick Check:\n- Can you draw the lifecycle or architecture from scratch?\n- Can you explain one real-world trade-off this mechanism introduces?${weakHint}`,
    practice: `[Demo Mode Practice Questions for "${topic}"]\n\n1. (Foundational) In your own words, what primary problem does ${topic} solve?\n2. (Application) Walk through what happens when a step fails or receives unexpected input.\n3. (Comparison) Compare two strategies covered in this chapter and state when you would prefer each.\n\nHint: Review the chapter summary and focus on trade-offs rather than single definitions.`,
    hint: `[Demo Mode Guiding Hint for "${topic}"]\n\nDon't jump straight to the final answer! Ask yourself:\n- Which layer, component, or rule is responsible for guaranteeing correctness here?\n- Eliminate the two options that violate the core definition.\n- Re-read the keywords in the question ("guaranteed", "order", "stateless", or "normal form") — one of them directly points to the answer.`,
    recommend: `[Demo Mode Recommended Study Path]\n\n1. Revisit "${topic}" key definitions and work through one diagram example.\n2. Attempt a short targeted practice quiz to confirm retention.\n3. Move to the next connected chapter once you consistently score above 75%.${weakHint}`,
  };

  return {
    mode: 'demo',
    model: 'demo-fallback',
    notice:
      'Demo mode active: GEMINI_API_KEY is not configured on the server. Showing structured sample study guidance instead of a live AI model response.',
    reply: replies[req.mode] || replies.ask,
    followUpSuggestions: [
      `Explain ${topic} with a simple analogy`,
      `Give me a step-by-step breakdown of ${topic}`,
      `Create 3 practice questions for ${topic}`,
    ],
  };
}

export async function askLearningAssistant(req: AssistantRequest): Promise<AssistantResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    return buildDemoReply(req);
  }

  const weakLine =
    req.weakTopics && req.weakTopics.length > 0
      ? `Student's recent weak topics: ${req.weakTopics.join(', ')}.`
      : 'No weak topics recorded yet.';

  const systemInstruction = [
    'You are the EDU GENIUS AI Learning Assistant, a warm, precise computer science & engineering tutor for college students.',
    MODE_INSTRUCTIONS[req.mode],
    'Keep formatting clean and readable with concise paragraphs, numbered steps, or short bullet points. Do not use raw HTML.',
    'Do not reveal quiz answer keys directly when in hint mode.',
    weakLine,
  ].join('\n');

  const contextParts: string[] = [];
  if (req.courseTitle) contextParts.push(`Course: ${req.courseTitle}`);
  if (req.topicTitle) contextParts.push(`Topic: ${req.topicTitle}`);
  if (req.materialContext) {
    contextParts.push(`Relevant Lesson Notes:\n${req.materialContext.slice(0, 2800)}`);
  }
  contextParts.push(`Student Request:\n${req.prompt}`);

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: systemInstruction,
    input: contextParts.join('\n\n'),
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI assistant returned an empty response. Please try again.');
  }

  const topicLabel = req.topicTitle || req.courseTitle || 'this topic';
  return {
    mode: 'live',
    model: 'gemini-helium',
    reply: text,
    followUpSuggestions: [
      `Summarize ${topicLabel} for revision`,
      `Give me a hint-only challenge on ${topicLabel}`,
      `What should I study after ${topicLabel}?`,
    ],
  };
}

export interface GeneratedQuestionDraft {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  conceptTag: string;
}

interface GenerateQuizParams {
  courseTitle: string;
  topicTitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  questionCount: number;
  questionType?: string;
}

export async function generateQuizDrafts(params: GenerateQuizParams): Promise<{
  mode: 'live' | 'demo';
  model: string;
  notice?: string;
  questions: GeneratedQuestionDraft[];
}> {
  const count = Math.min(Math.max(Math.round(params.questionCount), 2), 10);
  const ai = getGeminiClient();

  if (!ai) {
    const samplePool: GeneratedQuestionDraft[] = Array.from({ length: count }).map((_, i) => ({
      prompt: `[Sample Draft ${i + 1}] Which principle best describes a core concept of ${params.topicTitle} in ${params.courseTitle}?`,
      options: [
        `Structured abstraction and deterministic verification of ${params.topicTitle} rules`,
        'Ignoring state invariants to skip error checking completely',
        'Hardcoding static values for every runtime input path',
        'Disabling all modular boundaries between subsystems',
      ],
      correctIndex: 0,
      explanation: `In ${params.courseTitle}, ${params.topicTitle} relies on well-defined abstractions and predictable invariants. (Demo mode sample — edit before publishing.)`,
      difficulty: params.difficulty,
      conceptTag: params.topicTitle,
    }));

    return {
      mode: 'demo',
      model: 'demo-fallback',
      notice:
        'Demo mode active: GEMINI_API_KEY is not configured. Generated sample draft questions that you can edit before publishing.',
      questions: samplePool,
    };
  }

  const schema = {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        prompt: { type: 'string' },
        options: {
          type: 'array',
          items: { type: 'string' },
        },
        correctIndex: { type: 'integer' },
        explanation: { type: 'string' },
        difficulty: { type: 'string' },
        conceptTag: { type: 'string' },
      },
      required: ['prompt', 'options', 'correctIndex', 'explanation', 'difficulty', 'conceptTag'],
    },
  };

  const instruction = [
    `Generate exactly ${count} high-quality college-level multiple-choice questions.`,
    `Course: ${params.courseTitle}`,
    `Topic: ${params.topicTitle}`,
    `Difficulty: ${params.difficulty}`,
    params.questionType ? `Focus style: ${params.questionType}` : '',
    'Each question must have EXACTLY 4 distinct plausible options, a zero-based correctIndex (0, 1, 2, or 3), a clear explanation of why the correct option is right, difficulty matching the requested tier, and a concise conceptTag (2-4 words).',
    'Avoid trivial or ambiguous wording.',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: instruction,
    system_instruction:
      'You are a rigorous computer science professor authoring fair, accurate exhibition-quality exam questions.',
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
    store: false,
  });

  const raw = interaction.output_text?.trim() || '[]';
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('AI Quiz Generator returned invalid question data.');
  }

  const cleaned: GeneratedQuestionDraft[] = parsed.slice(0, count).map((item) => {
    const obj = item as Record<string, unknown>;
    const rawOpts = Array.isArray(obj.options) ? obj.options.map((o) => String(o)) : [];
    while (rawOpts.length < 4) rawOpts.push('None of the above');
    const correctIdx = Number(obj.correctIndex);
    const safeIdx = Number.isInteger(correctIdx) && correctIdx >= 0 && correctIdx <= 3 ? correctIdx : 0;
    const diffRaw = String(obj.difficulty || params.difficulty);
    const safeDiff: 'Beginner' | 'Intermediate' | 'Advanced' =
      diffRaw === 'Beginner' || diffRaw === 'Advanced' ? diffRaw : 'Intermediate';

    return {
      prompt: String(obj.prompt || '').trim(),
      options: [rawOpts[0], rawOpts[1], rawOpts[2], rawOpts[3]],
      correctIndex: safeIdx,
      explanation: String(obj.explanation || '').trim(),
      difficulty: safeDiff,
      conceptTag: String(obj.conceptTag || params.topicTitle).trim().slice(0, 48),
    };
  });

  return {
    mode: 'live',
    model: 'gemini-helium',
    questions: cleaned,
  };
}
