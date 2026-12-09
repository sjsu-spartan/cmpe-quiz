import { useState, useMemo, useEffect } from 'react';
import type { ExamModulesInfo, ExamPaper, Question } from '../types';
import type { CompletedExamRecord, QuizPrefs } from '../utils/storage';

interface ModeSelectionProps {
  courseId: string;
  courseTitle: string;
  questions: Question[];
  examPapers?: ExamPaper[];
  /** The instructor's final-exam module weights (CMPE 249 and CMPE 258 only). */
  examModules?: ExamModulesInfo;
  prefs: QuizPrefs;
  onPrefsChange: (patch: Partial<QuizPrefs>) => void;
  completedExams?: Record<string, CompletedExamRecord>;
  missedCount?: number;
  onStartMissed?: (shouldShuffle: boolean, skipSA: boolean) => void;
  onStartQuiz: (count: number, tier?: string, part?: string, shouldShuffle?: boolean, parts?: string[], filterLabel?: string, focus?: boolean, skipSA?: boolean) => void;
  onStartExam: (paper: ExamPaper) => void;
  onOpenShortAnswers?: () => void;
  onBack: () => void;
}

function getAvailableTiers(questions: Question[]): string[] {
  const tiers = new Set(questions.map((q) => q.tier).filter(Boolean));
  return [...tiers].sort();
}

/** Parts are detected from lectureReference values that follow the "Part N: ..." naming
 * convention (currently only CMPE 253's 19-part bank), sorted numerically by part number. */
function getAvailableParts(questions: Question[]): string[] {
  const parts = new Set(
    questions.map((q) => q.lectureReference).filter((ref): ref is string => !!ref && /^Part \d+:/.test(ref))
  );
  return [...parts].sort((a, b) => {
    const na = parseInt(a.match(/^Part (\d+):/)?.[1] ?? '0', 10);
    const nb = parseInt(b.match(/^Part (\d+):/)?.[1] ?? '0', 10);
    return na - nb;
  });
}

/** Strips the "Part N: " prefix for display purposes only; the full string (with
 * "Part N: ") is still used internally as the lectureReference filter value and is
 * what's stored in the data file. */
function stripPartPrefix(part: string): string {
  return part.replace(/^Part \d+:\s*/, '');
}

type TopicTier = 'high' | 'medium' | 'low';

/** CMPE 249 and CMPE 258 parts each contain a mix of per-question tiers (unlike
 * CMPE 253's single-tier-per-part banks), so there's no one tier to show in the Part
 * dropdown by default. These are manual topic-level judgment calls (not a plurality
 * of the per-question tiers) distinguishing historical/survey/company-trivia content
 * (lower exam priority) from foundational, mechanism-level content that later topics
 * build on and that is central to current practice (higher priority) -- display-only,
 * does not alter any question's stored per-question tier in the data file. Keyed by
 * part number parsed from "Part N: ...", per course. Parts not listed fall back to
 * whichever tier has the most questions in that part. */
const CMPE249_PART_TOPIC_TIER: Record<number, TopicTier> = {
  1: 'high', 2: 'low', 3: 'low', 4: 'high', 5: 'high', 6: 'high', 7: 'high',
  8: 'high', 9: 'medium', 10: 'medium', 11: 'high', 12: 'high', 13: 'medium',
  14: 'medium', 15: 'medium', 16: 'medium', 17: 'medium', 18: 'high', 19: 'high',
  20: 'medium', 21: 'low', 22: 'high', 23: 'high', 24: 'high', 25: 'high', 26: 'high',
  27: 'high', 28: 'high', 29: 'medium', 30: 'medium', 31: 'medium', 32: 'high', 33: 'high',
  34: 'high', 35: 'medium', 36: 'high', 37: 'medium', 38: 'low', 39: 'high',
  40: 'high', 41: 'medium', 42: 'high', 43: 'low', 44: 'medium', 45: 'medium',
  46: 'high', 47: 'high', 48: 'high', 49: 'high', 50: 'medium', 51: 'high',
  52: 'high', 53: 'high', 54: 'high', 55: 'high', 56: 'high',
  57: 'high', 58: 'high', 59: 'medium', 60: 'medium', 61: 'high', 62: 'high',
  63: 'high', 64: 'high', 65: 'medium', 66: 'medium', 67: 'medium', 68: 'low',
  69: 'high', 71: 'high', 72: 'high', 73: 'high', 74: 'high', 75: 'high',
  76: 'high', 77: 'high', 78: 'high', 79: 'medium', 80: 'medium', 81: 'high',
  82: 'medium', 83: 'medium', 84: 'high', 85: 'medium', 86: 'medium',
  87: 'high', 88: 'medium', 89: 'high',
  90: 'high', 91: 'medium', 92: 'high', 93: 'high', 94: 'medium',
  95: 'high', 96: 'medium', 97: 'high', 98: 'high', 99: 'medium', 100: 'high', 101: 'medium', 102: 'medium',
};

const CMPE258_PART_TOPIC_TIER: Record<number, TopicTier> = {
  1: 'medium', 2: 'medium', 3: 'low', 4: 'medium', 5: 'high', 6: 'high', 7: 'high',
  8: 'high', 9: 'medium', 10: 'high', 11: 'medium', 12: 'medium', 13: 'high',
  14: 'high', 15: 'medium', 16: 'high', 17: 'high', 18: 'high', 19: 'medium',
  20: 'high', 21: 'high', 22: 'low', 23: 'medium', 24: 'high', 25: 'high',
  26: 'low', 27: 'low', 28: 'medium', 29: 'low', 30: 'high', 31: 'high',
  32: 'high', 33: 'high', 34: 'medium', 35: 'high', 36: 'high', 37: 'high',
  38: 'high', 39: 'medium', 40: 'high', 41: 'medium', 42: 'medium', 43: 'medium',
  44: 'medium', 45: 'medium', 46: 'medium', 47: 'high', 48: 'high', 49: 'high',
  50: 'high', 51: 'low', 52: 'high', 53: 'high', 54: 'high', 55: 'high',
  56: 'high', 57: 'high', 58: 'high', 59: 'high', 60: 'medium', 61: 'high',
  62: 'high', 63: 'medium', 64: 'medium', 65: 'medium', 66: 'high',
  67: 'high', 68: 'high', 69: 'high',
  70: 'high', 71: 'high', 72: 'medium', 73: 'high', 74: 'high',
  75: 'medium', 76: 'high', 77: 'high', 78: 'medium', 79: 'high', 80: 'medium',
};

const PART_TOPIC_TIER_BY_COURSE: Record<string, Record<number, TopicTier>> = {
  cmpe249: CMPE249_PART_TOPIC_TIER,
  cmpe258: CMPE258_PART_TOPIC_TIER,
};

interface PartGroupDef {
  label: string;
  parts: number[];
}

const CMPE249_PART_GROUPS: PartGroupDef[] = [
  { label: '1A. Physical AI, SAE Levels & System Loop', parts: [1, 2, 3, 4, 5] },
  { label: '1B. Classical Modular Stacks & Platforms', parts: [6, 21, 22] },
  { label: '1C. Safety, Digital Twins, Data Engine & Agentic Workflows', parts: [17, 18, 19, 20] },
  { label: '2A. Camera Hardware & CNN Backbones', parts: [23, 24, 25, 26, 27] },
  { label: '2B. Two-Stage Detectors (R-CNN to Faster R-CNN)', parts: [28, 29, 30, 31, 32, 33] },
  { label: '2C. Single-Stage Detectors (YOLO v3 to YOLO11)', parts: [34, 35, 36, 37, 38, 43, 44, 45, 46, 47, 48, 49, 50, 51] },
  { label: '2D. 2D Metrics, Annotations & KITTI Calibration', parts: [39, 40, 41, 42] },
  { label: '2E. Vision Transformers & DETR Family (incl. RT-DETR)', parts: [52, 53, 54, 55, 56, 92] },
  { label: '3A. VoxelNet, SECOND & PointPillars (LiDAR 3D, Post-Midterm)', parts: [57, 58, 59, 60, 96] },
  { label: '3B. CenterPoint, 3D Families & 3D Metrics (Post-Midterm)', parts: [61, 62, 63] },
  { label: '3C. LiDAR Sensing, Segmentation & Panoptic Quality (Post-Midterm)', parts: [90, 91, 93, 95] },
  { label: '4A. Monocular Depth, Monodepth2, DPT & Depth Foundation Models', parts: [64, 65, 66, 68, 97, 98] },
  { label: '4B. Explicit BEV Design & Depth Lifting (LSS, BEVDepth)', parts: [7, 9, 10, 11, 67, 69, 99] },
  { label: '4C. Query-Based BEV Transformers & Fusion (BEVFormer, PETR)', parts: [71, 72, 73, 74, 75, 77] },
  { label: '5A. 3D Semantic Occupancy Foundations & Tesla Occupancy', parts: [8, 76, 78] },
  { label: '5B. Occupancy Architectures (MonoScene, TPVFormer, FlashOcc)', parts: [79, 80, 83] },
  { label: '5C. Occupancy Metrics, Losses & Output Maturity', parts: [81, 82, 84] },
  { label: '6A. End-to-End Paradigms, Tradeoffs & Early E2E (2018-2022)', parts: [12, 13, 87, 88] },
  { label: '6B. Differentiable Modular Stacks, Post-UniAD Planning & Tesla Lanes (UniAD)', parts: [85, 89, 94, 100] },
  { label: '6C. Industry E2E Deployments, VLA/VLM Driving & World Models', parts: [14, 15, 16, 86, 101, 102] },
];

const CMPE258_PART_GROUPS: PartGroupDef[] = [
  { label: '1A. Landscape, History & Learning Paradigms', parts: [1, 2, 3, 4] },
  { label: '1B. Probabilistic Objectives, Activations & Backprop', parts: [5, 6, 7, 8] },
  { label: '1C. PyTorch Autograd, Graphs & Loss Functions', parts: [9, 10, 11, 12, 13] },
  { label: '2A. Optimizers (SGD, Momentum, Adagrad, Adam, AdamW)', parts: [14, 15, 16, 17] },
  { label: '2B. Dropout & Regularization Variants', parts: [18, 19] },
  { label: '3A. CNN Mechanics & Classic Architectures (LeNet to ResNet)', parts: [20, 21, 22, 23, 24] },
  { label: '3B. Normalization Layers & Efficient CNNs', parts: [25, 26, 27, 28, 29] },
  { label: '3C. Knowledge Distillation', parts: [30] },
  { label: '4A. Recurrent Networks (RNN, BPTT, LSTM, GRU)', parts: [31, 32, 33, 34] },
  { label: '4B. Attention & Transformer Architecture', parts: [35, 36, 37] },
  { label: '5A. Encoders, Tokenization, SBERT & RAG (Post-Midterm)', parts: [38, 39, 40, 41, 42, 43, 44] },
  { label: '5B. Seq2Seq, Decoder-Only GPT, PPL & BPB (Post-Midterm)', parts: [45, 46, 47, 48, 49, 50, 51] },
  { label: '5C. Scaling Laws, Data Engineering & Decoding (Post-Midterm)', parts: [70, 71, 72, 73, 74] },
  { label: '6A. RLHF, PPO & DPO Preference Alignment (Post-Midterm)', parts: [52, 53, 54, 55, 61] },
  { label: '6B. Reasoning RL & GRPO (DeepSeek-R1, Post-Midterm)', parts: [56, 57, 58, 59, 60] },
  { label: '6C. On-Policy Distillation & LLM Phases (OPD, MOPD)', parts: [62, 63, 64, 65] },
  { label: '6D. Multi-Round Agent RL, Process Reward Models & LoRA', parts: [66, 67, 68, 69] },
  { label: '7A. ViT, CLIP, BLIP, BLIP-2, Flamingo & Modern VLMs (Post-Midterm)', parts: [75, 76, 77, 78, 79, 80] },
];

const PART_GROUPS_BY_COURSE: Record<string, PartGroupDef[]> = {
  cmpe249: CMPE249_PART_GROUPS,
  cmpe258: CMPE258_PART_GROUPS,
};

interface CoarseGroupDef {
  id: string;
  label: string;
  parts: number[];
}

const COARSE_GROUPS_BY_COURSE: Record<string, CoarseGroupDef[]> = {
  cmpe249: [
    { id: 'g1', label: 'Group 1: Foundations of Physical AI & AV Architectures', parts: [1, 2, 3, 4, 5, 6, 17, 18, 19, 20, 21, 22] },
    { id: 'g2', label: 'Group 2: 2D Camera Perception, Backbones & Detection (R-CNN, YOLO, DETR)', parts: [23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 92] },
    { id: 'g3', label: 'Group 3: 3D LiDAR Perception & 3D Metrics (Post-Midterm)', parts: [57, 58, 59, 60, 61, 62, 63, 90, 91, 93, 95, 96] },
    { id: 'g4', label: 'Group 4: Camera 3D, Depth Foundation Models & BEV Transformers', parts: [7, 9, 10, 11, 64, 65, 66, 67, 68, 69, 71, 72, 73, 74, 75, 77, 97, 98, 99] },
    { id: 'g5', label: 'Group 5: 3D Semantic Occupancy Perception', parts: [8, 76, 78, 79, 80, 81, 82, 83, 84] },
    { id: 'g6', label: 'Group 6: Lanes, End-to-End Driving (UniAD) & VLA/VLM Stacks', parts: [12, 13, 14, 15, 16, 85, 86, 87, 88, 89, 94, 100, 101, 102] },
  ],
  cmpe258: [
    { id: 'g1', label: 'Group 1: Foundations, Loss Functions & PyTorch (Topics 01-13)', parts: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] },
    { id: 'g2', label: 'Group 2: Optimization & Regularization (Topics 14-19)', parts: [14, 15, 16, 17, 18, 19] },
    { id: 'g3', label: 'Group 3: CNNs, Normalization & Distillation (Topics 20-30)', parts: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30] },
    { id: 'g4', label: 'Group 4: Sequence Modeling (RNN/LSTM/GRU) & Transformers (Topics 31-37)', parts: [31, 32, 33, 34, 35, 36, 37] },
    { id: 'g5', label: 'Group 5: Language Models, Retrieval, Decoding & Scaling (Topics 38-51, 70-74)', parts: [38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 70, 71, 72, 73, 74] },
    { id: 'g6', label: 'Group 6: LLM Post-Training, Agentic RL, PRMs & LoRA (Topics 52-69)', parts: [52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69] },
    { id: 'g7', label: 'Group 7: Multimodal Deep Learning & Vision-Language Models (Topics 75-80)', parts: [75, 76, 77, 78, 79, 80] },
  ],
};

const TOPIC_TIER_LABEL: Record<'high' | 'medium' | 'low', string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

/** Returns a short tier label to show in front of a Part's name in the dropdown.
 * Single-tier parts (e.g. CMPE 253) just use their one real tier. Mixed-tier parts
 * use the per-course topic-level override tables above (CMPE 249 and CMPE 258;
 * each course restarts its own Part numbering at 1, so lookups are keyed by
 * course). Parts without an entry fall through to the per-part dominant-tier
 * computation below. */
function getPartTierLabel(courseId: string, part: string, partTiers: string[], partQuestions: Question[]): string {
  if (partTiers.length === 1) {
    return partTiers[0].replace(/^Tier \S+ — /, '');
  }
  const topicTiers = PART_TOPIC_TIER_BY_COURSE[courseId];
  if (topicTiers) {
    const partNum = parseInt(part.match(/^Part (\d+):/)?.[1] ?? '', 10);
    const override = topicTiers[partNum];
    if (override) {
      return TOPIC_TIER_LABEL[override];
    }
  }
  const counts = new Map<string, number>();
  for (const q of partQuestions) {
    counts.set(q.tier, (counts.get(q.tier) ?? 0) + 1);
  }
  const dominant = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  return dominant.replace(/^Tier \S+ — /, '');
}

export function ModeSelection({
  courseId,
  courseTitle,
  questions,
  examPapers,
  examModules,
  prefs,
  onPrefsChange,
  completedExams,
  missedCount = 0,
  onStartMissed,
  onStartQuiz,
  onStartExam,
  onOpenShortAnswers,
  onBack,
}: ModeSelectionProps) {
  const shuffle = prefs.shuffle;
  const skipSA = prefs.skipSA;
  const setShuffle = (fn: (prev: boolean) => boolean) => onPrefsChange({ shuffle: fn(prefs.shuffle) });
  const setSkipSA = (fn: (prev: boolean) => boolean) => onPrefsChange({ skipSA: fn(prefs.skipSA) });
  const tiers = useMemo(() => getAvailableTiers(questions), [questions]);
  const parts = useMemo(() => getAvailableParts(questions), [questions]);
  const [selectedPart, setSelectedPart] = useState('');
  const hasModules = !!examModules;
  const hasMocks = !!examPapers && examPapers.length > 0;
  const activeTab: 'modules' | 'practice' | 'mock' =
    prefs.activeTab === 'modules' && !hasModules
      ? 'practice'
      : prefs.activeTab === 'mock' && !hasMocks
      ? hasModules
        ? 'modules'
        : 'practice'
      : prefs.activeTab;
  const setActiveTab = (tab: 'modules' | 'practice' | 'mock') => onPrefsChange({ activeTab: tab });
  const total = questions.length;
  const saCount = useMemo(() => questions.filter((q) => q.type === 'sa').length, [questions]);
  const allFocusQuestions = useMemo(() => questions.filter((q) => q.focus), [questions]);
  const probScope: 'all' | 'focus' = allFocusQuestions.length > 0 ? prefs.probScope : 'all';
  const setProbScope = (scope: 'all' | 'focus') => onPrefsChange({ probScope: scope });

  useEffect(() => {
    setSelectedPart('');
  }, [courseId]);

  const partByNum = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of parts) {
      const m = p.match(/^Part (\d+):/);
      if (m) map.set(parseInt(m[1], 10), p);
    }
    return map;
  }, [parts]);

  const partTiers = useMemo(
    () => getAvailableTiers(questions.filter((q) => q.lectureReference === selectedPart)),
    [questions, selectedPart]
  );

  const handlePartChange = (part: string) => {
    setSelectedPart(part);
  };

  const partTotalCount = useMemo(
    () => questions.filter((q) => q.lectureReference === selectedPart).length,
    [questions, selectedPart]
  );

  const partTierCount = (tier: string) =>
    questions.filter((q) => q.lectureReference === selectedPart && q.tier === tier).length;

  const probPool = probScope === 'focus' && allFocusQuestions.length > 0 ? allFocusQuestions : questions;

  const sortedExamPapers = useMemo(() => {
    if (!examPapers || examPapers.length === 0) return [];
    return [...examPapers].sort((a, b) => a.paperNum - b.paperNum);
  }, [examPapers]);

  const partTierLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const part of parts) {
      const partQuestions = questions.filter((q) => q.lectureReference === part);
      const thisPartTiers = getAvailableTiers(partQuestions);
      labels.set(part, getPartTierLabel(courseId, part, thisPartTiers, partQuestions));
    }
    return labels;
  }, [courseId, parts, questions]);

  return (
    <div className="screen-content">
      <div className="card">
        <div className="mode-header">
          <button className="back-btn" onClick={onBack}>← Back</button>
          <h2>{courseTitle}</h2>
          <p className="mode-subtitle">{total} questions available</p>
        </div>

        {(hasModules || hasMocks) && (
          <div className="mode-tabs" role="tablist" aria-label="Study mode">
            {hasModules && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'modules'}
                className={`mode-tab ${activeTab === 'modules' ? 'active' : ''}`}
                onClick={() => setActiveTab('modules')}
              >
                Modules <span className="mode-tab-count">{examModules!.modules.length}</span>
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'practice'}
              className={`mode-tab ${activeTab === 'practice' ? 'active' : ''}`}
              onClick={() => setActiveTab('practice')}
            >
              Practice <span className="mode-tab-count">{total}</span>
            </button>
            {hasMocks && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'mock'}
                className={`mode-tab ${activeTab === 'mock' ? 'active' : ''}`}
                onClick={() => setActiveTab('mock')}
              >
                Mock Exams <span className="mode-tab-count">{sortedExamPapers.length}</span>
              </button>
            )}
          </div>
        )}

        {activeTab === 'modules' && examModules && (
          <div className="mode-section exam-weights">
            <div className="exam-weight-list">
              {examModules.modules.map((m) => {
                const refs = new Set(m.parts.map((n) => partByNum.get(n)).filter((p): p is string => !!p));
                const modQuestions = questions.filter((q) => !!q.lectureReference && refs.has(q.lectureReference));
                const focusQuestions = modQuestions.filter((q) => q.focus);
                const focusRefs = [...new Set(focusQuestions.map((q) => q.lectureReference).filter((p): p is string => !!p))];
                return (
                  <div key={m.id} className="exam-weight-row">
                    <div className="exam-weight-head">
                      <span className="exam-weight-name">Module {m.number}: {m.name}</span>
                      <span className="exam-weight-pct">{Math.round(m.weight * 100)}%</span>
                    </div>
                    <div className="breakdown-bar-track">
                      <div className="breakdown-bar-fill" style={{ width: `${m.weight * 100 * 3}%`, background: 'var(--color-primary)' }} />
                    </div>
                    {m.topics && m.topics.length > 1 && (
                      <ul className="exam-weight-topics">
                        {m.topics.map((t) => {
                          const trefs = new Set(t.parts.map((n) => partByNum.get(n)).filter((p): p is string => !!p));
                          const tq = questions.filter((q) => !!q.lectureReference && trefs.has(q.lectureReference));
                          return (
                            <li key={t.name}>
                              <span className="exam-weight-topic-name">{t.name}</span>
                              <span className="exam-weight-topic-pct">{(t.weight * 100).toFixed(1)}%</span>
                              <span className="exam-weight-topic-q">{tq.length}q</span>
                              {tq.length > 0 && (
                                <button
                                  className="exam-weight-practice exam-weight-practice-small"
                                  onClick={() =>
                                    onStartQuiz(tq.length, undefined, undefined, shuffle, [...trefs], `${t.name} (${(t.weight * 100).toFixed(1)}% of exam)`, false, skipSA)
                                  }
                                >
                                  Practice
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className="exam-weight-meta">
                      <span>
                        {m.phase === 'pre' ? 'Pre-midterm' : 'Post-midterm'} · {m.topics ? m.topics.length : m.parts.length} topics · {modQuestions.length} questions
                      </span>
                      {refs.size > 0 && modQuestions.length > 0 && (
                        <div className="exam-weight-actions">
                          {focusQuestions.length > 0 && (
                            <button
                              className="exam-weight-practice"
                              onClick={() =>
                                onStartQuiz(
                                  focusQuestions.length,
                                  undefined,
                                  undefined,
                                  shuffle,
                                  focusRefs,
                                  `Module ${m.number} focus`,
                                  true,
                                  skipSA
                                )
                              }
                              title="Shorter review set covering this module's key concepts"
                            >
                              Focus set ({focusQuestions.length})
                            </button>
                          )}
                          <button
                            className="exam-weight-practice"
                            onClick={() =>
                              onStartQuiz(
                                modQuestions.length,
                                undefined,
                                undefined,
                                shuffle,
                                [...refs],
                                `Module ${m.number} (${Math.round(m.weight * 100)}% of exam)`,
                                false,
                                skipSA
                              )
                            }
                          >
                            Practice this module
                          </button>
                        </div>
                      )}
                    </div>
                    {m.gaps.length > 0 && (
                      <details className="exam-weight-gaps">
                        <summary>
                          {m.gaps.length} outline topic{m.gaps.length > 1 ? 's' : ''} without material yet
                        </summary>
                        <ul>
                          {m.gaps.map((g) => (
                            <li key={g}>{g}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'mock' && sortedExamPapers.length > 0 && (
          <div className="mode-section">
            <h3 className="mode-section-title">📝 Mock Exams</h3>
            <p className="mode-section-hint">
              {sortedExamPapers[0].totalQuestions} questions · {sortedExamPapers[0].totalPoints} pts · {examModules ? "drawn by the instructor's module weights" : 'cumulative, weighted toward recent material'}. Answers are graded when you finish.
            </p>
            <div className="mode-exam-grid">
              {sortedExamPapers.map((paper) => {
                const done = completedExams?.[String(paper.paperNum)];
                return (
                <button
                  key={paper.paperNum}
                  className={`mode-exam-btn ${done ? 'exam-done' : ''}`}
                  onClick={() => onStartExam(paper)}
                >
                  <div className="exam-paper-top">
                    <span className="exam-paper-label">Exam {paper.paperNum}</span>
                    {done ? (
                      <span className="exam-paper-done-badge" title={`Completed ${new Date(done.completedAt).toLocaleDateString()}`}>
                        ✓ {done.pct}%
                      </span>
                    ) : (
                      <span className="exam-paper-badge">{Math.round(paper.postMidtermShare * 100)}% post-midterm</span>
                    )}
                  </div>
                  <div className="exam-paper-sub">
                    {paper.totalQuestions} questions · {paper.totalPoints} pts{done ? ` · ${Math.round(paper.postMidtermShare * 100)}% post-midterm` : ''}
                  </div>
                  {paper.moduleCounts && (
                    <div className="exam-paper-chips" title="Questions per module in this paper">
                      {Object.entries(paper.moduleCounts)
                        .filter(([, n]) => n > 0)
                        .map(([id, n]) => (
                          <span key={id} className="exam-paper-chip">
                            {id.toUpperCase()} {n}
                          </span>
                        ))}
                    </div>
                  )}
                </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'practice' && (tiers.length > 0 || total > 0) && (
          <div className="mode-section">
            <div className="mode-section-head">
              <h3 className="mode-section-title">By Exam Probability</h3>
              {allFocusQuestions.length > 0 && (
                <div className="scope-switch" role="group" aria-label="Question source">
                  <button
                    type="button"
                    className={`scope-btn ${probScope === 'focus' ? 'active' : ''}`}
                    onClick={() => setProbScope('focus')}
                  >
                    Focus set ({allFocusQuestions.length})
                  </button>
                  <button
                    type="button"
                    className={`scope-btn ${probScope === 'all' ? 'active' : ''}`}
                    onClick={() => setProbScope('all')}
                  >
                    All ({total})
                  </button>
                </div>
              )}
            </div>
            <div className="mode-tiers">
              <button
                className="mode-tier-btn"
                onClick={() =>
                  onStartQuiz(
                    probPool.length,
                    undefined,
                    undefined,
                    shuffle,
                    undefined,
                    probScope === 'focus' ? 'Focus Set (All Modules)' : undefined,
                    probScope === 'focus',
                    skipSA
                  )
                }
              >
                <span className="tier-badge">{probScope === 'focus' ? '⭐' : '📋'}</span>
                <span className="tier-label">
                  {probScope === 'focus' ? 'All Focus Set Questions' : 'All Questions'}
                </span>
                <span className="tier-count">{probPool.length}q</span>
              </button>
              {missedCount > 0 && onStartMissed && (
                <button
                  className="mode-tier-btn"
                  onClick={() => onStartMissed(shuffle, skipSA)}
                >
                  <span className="tier-badge">🔄</span>
                  <span className="tier-label">Missed Questions (Review)</span>
                  <span className="tier-count">{missedCount}q</span>
                </button>
              )}
              {tiers.map((tier) => {
                const count = probPool.filter((q) => q.tier === tier).length;
                if (count === 0) return null;
                const shortLabel = tier.replace(/^Tier \d+ — /, '');
                const isHigh = tier.includes('Highest') || tier.includes('Tier 1');
                return (
                  <button
                    key={tier}
                    className={`mode-tier-btn ${isHigh ? 'tier-high' : ''}`}
                    onClick={() =>
                      onStartQuiz(
                        count,
                        tier,
                        undefined,
                        shuffle,
                        undefined,
                        probScope === 'focus' ? `Focus Set · ${shortLabel}` : undefined,
                        probScope === 'focus',
                        skipSA
                      )
                    }
                  >
                    <span className="tier-badge">{isHigh ? '🏆' : '⭐'}</span>
                    <span className="tier-label">{shortLabel}</span>
                    <span className="tier-count">{count}q</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'practice' && !hasModules && parts.length > 0 && (
          <div className="mode-section">
            <h3 className="mode-section-title">By Individual Topic</h3>
            <div className="mode-part-row">
              <select
                className="review-tier-select mode-part-select"
                value={selectedPart}
                onChange={(e) => handlePartChange(e.target.value)}
              >
                <option value="">Choose a part…</option>
                {(() => {
                  const groupDefs = PART_GROUPS_BY_COURSE[courseId];
                  if (!groupDefs) {
                    return parts.map((part) => (
                      <option key={part} value={part}>
                        {partTierLabels.get(part)} — {stripPartPrefix(part)}
                      </option>
                    ));
                  }
                  const partByNum = new Map<number, string>();
                  for (const p of parts) {
                    const m = p.match(/^Part (\d+):/);
                    if (m) partByNum.set(parseInt(m[1], 10), p);
                  }
                  const used = new Set<number>();
                  const groups = groupDefs
                    .map((g) => {
                      const items = g.parts
                        .map((n) => partByNum.get(n))
                        .filter((p): p is string => !!p);
                      g.parts.forEach((n) => used.add(n));
                      return { label: g.label, items };
                    })
                    .filter((g) => g.items.length > 0);
                  const ungrouped = parts.filter((p) => {
                    const m = p.match(/^Part (\d+):/);
                    return !m || !used.has(parseInt(m[1], 10));
                  });
                  return (
                    <>
                      {groups.map((g) => (
                        <optgroup key={g.label} label={g.label}>
                          {g.items.map((part) => (
                            <option key={part} value={part}>
                              {partTierLabels.get(part)} — {stripPartPrefix(part)}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                      {ungrouped.length > 0 && (
                        <optgroup label="Other Topics">
                          {ungrouped.map((part) => (
                            <option key={part} value={part}>
                              {partTierLabels.get(part)} — {stripPartPrefix(part)}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </>
                  );
                })()}
              </select>
              {selectedPart && (
                partTiers.length > 1 ? (
                  <div className="mode-part-tier-pills">
                    <button
                      className="mode-part-tier-pill"
                      onClick={() => onStartQuiz(partTotalCount, undefined, selectedPart, shuffle, undefined, undefined, false, skipSA)}
                    >
                      All <span className="pill-count">{partTotalCount}q</span>
                    </button>
                    {partTiers.map((tier) => {
                      const shortLabel = tier.replace(/^Tier \d+ — /, '');
                      const isHigh = tier.includes('Highest') || tier.includes('Tier 1');
                      return (
                        <button
                          key={tier}
                          className={`mode-part-tier-pill ${isHigh ? 'tier-high' : ''}`}
                          onClick={() => onStartQuiz(partTierCount(tier), tier, selectedPart, shuffle, undefined, undefined, false, skipSA)}
                        >
                          {shortLabel} <span className="pill-count">{partTierCount(tier)}q</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <button
                    className="mode-preset-btn custom-go-btn mode-part-go-btn"
                    onClick={() => onStartQuiz(partTotalCount, undefined, selectedPart, shuffle)}
                  >
                    Start 📖
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {activeTab !== 'mock' && (
          <div className="mode-section">
            <div className="mode-controls">
              <label className="toggle-row">
                <span className="toggle-label-text">Shuffle questions</span>
                <div className="toggle" onClick={() => setShuffle((s) => !s)}>
                  <div className={`toggle-knob ${shuffle ? 'on' : ''}`} />
                </div>
              </label>
              {saCount > 0 && (
                <>
                  <label className="toggle-row">
                    <span className="toggle-label-text">Skip short answers ({saCount})</span>
                    <div className="toggle" onClick={() => setSkipSA((s) => !s)}>
                      <div className={`toggle-knob ${skipSA ? 'on' : ''}`} />
                    </div>
                  </label>
                  {onOpenShortAnswers && (
                    <button type="button" className="sa-view-all-btn" onClick={onOpenShortAnswers}>
                      📖 View All Short Answers ({saCount})
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {examModules && (
          <div className="mode-footer-notes">
            <p>{examModules.note}</p>
            <p>
              Topic weights are an equal split of each module across the instructor's outline bullets (an assumption; the instructor gave module weights only).
            </p>
            <p>
              Stated split: about {Math.round(examModules.statedSplit.pre * 100)}% pre-midterm and{' '}
              {Math.round(examModules.statedSplit.post * 100)}% post-midterm. The six module weights add to{' '}
              {Math.round(examModules.moduleSplit.pre * 100)}% and {Math.round(examModules.moduleSplit.post * 100)}%.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
