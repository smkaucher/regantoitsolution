<?php

namespace App\Http\Controllers;

use App\Services\SiteAssistant;
use Illuminate\Http\Request;

class AiChatController extends Controller
{
    public function send(Request $request, SiteAssistant $assistant)
    {
        $data = $this->validated($request);

        return response()->json($assistant->replyData($data['message'], $data['history'] ?? []));
    }

    /**
     * The same answer, sent as it is written: one JSON object per line, {"d": "some words"} for each piece and a last
     * {"done": true, "reply": "...", "whatsapp": ...} with the final text (WhatsApp tag already taken out).
     */
    public function stream(Request $request, SiteAssistant $assistant)
    {
        $data = $this->validated($request);
        $line = function (array $o) {
            echo json_encode($o, JSON_UNESCAPED_UNICODE) . "
";
            if (ob_get_level() > 0) {
                @ob_flush();
            }
            flush();
        };

        return response()->stream(function () use ($assistant, $data, $line) {
            $final = $assistant->stream($data['message'], $data['history'] ?? [], fn (string $d) => $line(['d' => $d]));
            $line(['done' => true, 'reply' => $final['reply'], 'whatsapp' => $final['whatsapp']]);
        }, 200, [
            'Content-Type' => 'application/x-ndjson; charset=utf-8',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no', // nginx: do not hold the reply back
        ]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'message' => 'required|string|max:1000',
            'history' => 'nullable|array|max:30',
            'history.*.role' => 'in:user,assistant',
            'history.*.content' => 'nullable|string|max:8000',
        ]);
    }
}
