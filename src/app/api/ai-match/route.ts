import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { userProfile, peers, currentGoal } = await req.json();

    if (!peers || peers.length === 0) {
      return NextResponse.json({
        recommendations: [],
        message: 'Belum ada rekan belajar lain di ruangan ini untuk dianalisis.',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // If Gemini API key is available, call Gemini 1.5 Flash / 2.0 Flash
    if (apiKey) {
      try {
        const prompt = `
Kamu adalah asisten AI pencocok rekan belajar (Peer Matchmaker) untuk mahasiswa di platform StudyVerse.
Berikut adalah data pengguna saat ini:
- Nama: ${userProfile.full_name}
- Jurusan: ${userProfile.major}
- Minat/Tags: ${userProfile.tags?.join(', ')}
- Target Belajar Saat Ini: ${currentGoal || 'Belajar mandiri'}

Berikut adalah daftar teman belajar yang sedang aktif di ruangan virtual:
${JSON.stringify(peers, null, 2)}

Tugasmu:
Pilih maksimal 3 orang yang PALING COCOK untuk diajak belajar bareng atau berkolaborasi berdasarkan irisan minat, relevansi topik target belajar, atau jurusan komplementer.
Balas HANYA dalam format JSON valid tanpa tanda markdown (seperti \`\`\`json) dengan struktur:
[
  {
    "user_id": "string",
    "match_score": 95, // persentase kecocokan 1-100
    "synergy_reason": "Alasan mengapa mereka cocok (1-2 kalimat dalam bahasa Indonesia)",
    "suggested_topic": "Topik diskusi awal atau kolaborasi yang direkomendasikan"
  }
]
`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const parsed = JSON.parse(text);
            return NextResponse.json({ recommendations: parsed, isRealAI: true });
          }
        }
      } catch (geminiError) {
        console.error('Gemini API call failed, falling back to smart heuristic:', geminiError);
      }
    }

    // Smart heuristic fallback (if no GEMINI_API_KEY is configured yet or API call failed)
    const userTags: string[] = userProfile.tags || [];
    const scoredPeers = peers.map((p: any) => {
      let score = 50;
      const peerTags: string[] = p.tags || [];
      const commonTags = userTags.filter((t) =>
        peerTags.some((pt) => pt.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(pt.toLowerCase()))
      );

      score += commonTags.length * 20;
      if (p.major && userProfile.major && p.major.toLowerCase() === userProfile.major.toLowerCase()) {
        score += 15;
      }
      if (p.status === 'studying') score += 10;

      const boundedScore = Math.min(98, Math.max(65, score));
      const topic = commonTags.length > 0 ? commonTags[0] : (p.tags?.[0] || 'Proyek Akademik');

      return {
        user_id: p.user_id,
        match_score: boundedScore,
        synergy_reason: `Memiliki kesamaan minat pada bidang ${topic} dan sedang aktif fokus di meja belajar yang sama.`,
        suggested_topic: `Diskusi seputar implementasi atau tantangan pada ${topic}`,
      };
    });

    scoredPeers.sort((a: any, b: any) => b.match_score - a.match_score);

    return NextResponse.json({
      recommendations: scoredPeers.slice(0, 3),
      isRealAI: false,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

