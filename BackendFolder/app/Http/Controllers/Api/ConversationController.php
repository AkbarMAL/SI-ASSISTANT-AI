<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreConversationRequest;
use App\Http\Requests\StoreMessageRequest;
use App\Http\Requests\UpdateConversationRequest;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ConversationController extends Controller
{
    public function index(Request $request, Project $project): AnonymousResourceCollection
    {
        $this->authorizeProject($request, $project);

        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $conversations = $project->conversations()
            ->with('latestMessage')
            ->withMax('messages', 'created_at')
            ->orderByRaw('COALESCE(messages_max_created_at, conversations.updated_at) DESC')
            ->orderByDesc('conversations.id')
            ->paginate($validated['per_page'] ?? 20)
            ->withQueryString();

        return ConversationResource::collection($conversations)
            ->additional([
                'success' => true,
                'message' => 'Daftar percakapan berhasil diambil.',
            ]);
    }

    public function store(StoreConversationRequest $request, Project $project): JsonResponse
    {
        $this->authorizeProject($request, $project);

        $conversation = $project->conversations()->create([
            'title' => $request->validated('title') ?? 'Percakapan '.now()->format('Y-m-d H:i'),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Percakapan berhasil dibuat.',
            'data' => ConversationResource::make($conversation->load('latestMessage')),
        ], 201);
    }

    public function show(Request $request, Project $project, Conversation $conversation): JsonResponse
    {
        $this->authorizeProject($request, $project);
        $this->authorizeConversationBelongsToProject($project, $conversation);

        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $messages = $conversation->messages()
            ->with('attachments.projectFile')
            ->orderBy('created_at')
            ->orderBy('id')
            ->cursorPaginate($validated['per_page'] ?? 50)
            ->withQueryString();

        return response()->json([
            'success' => true,
            'message' => 'Detail percakapan berhasil diambil.',
            'data' => [
                'conversation' => ConversationResource::make($conversation->load('latestMessage')),
                'messages' => MessageResource::collection($messages)->response()->getData(true),
            ],
        ]);
    }

    public function update(
        UpdateConversationRequest $request,
        Project $project,
        Conversation $conversation,
    ): JsonResponse {
        $this->authorizeProject($request, $project);
        $this->authorizeConversationBelongsToProject($project, $conversation);

        $conversation->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Judul percakapan berhasil diperbarui.',
            'data' => ConversationResource::make($conversation->fresh()->load('latestMessage')),
        ]);
    }

    public function destroy(
        Request $request,
        Project $project,
        Conversation $conversation,
    ): JsonResponse {
        $this->authorizeProject($request, $project);
        $this->authorizeConversationBelongsToProject($project, $conversation);

        $conversation->delete();

        return response()->json([
            'success' => true,
            'message' => 'Percakapan berhasil dihapus.',
        ]);
    }

    public function storeMessage(
        StoreMessageRequest $request,
        Project $project,
        Conversation $conversation,
    ): JsonResponse {
        $this->authorizeProject($request, $project);
        $this->authorizeConversationBelongsToProject($project, $conversation);

        $validated = $request->validated();

        $message = DB::transaction(function () use ($conversation, $validated) {
            $message = $conversation->messages()->create([
                'role' => 'user',
                'content' => $validated['content'],
            ]);

            foreach ($validated['attachment_ids'] ?? [] as $projectFileId) {
                $message->attachments()->create([
                    'project_file_id' => $projectFileId,
                ]);
            }

            return $message;
        });

        return response()->json([
            'success' => true,
            'message' => 'Pesan berhasil disimpan.',
            'data' => MessageResource::make($message->load('attachments.projectFile')),
        ], 201);
    }

    private function authorizeProject(Request $request, Project $project): void
    {
        abort_unless(
            $project->user_id === $request->user()->id,
            403,
            'Kamu tidak memiliki akses ke proyek ini.',
        );
    }

    private function authorizeConversationBelongsToProject(Project $project, Conversation $conversation): void
    {
        abort_unless(
            $conversation->project_id === $project->id,
            404,
            'Percakapan tidak ditemukan dalam proyek ini.',
        );
    }
}
