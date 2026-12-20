<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Services\ProjectFileStorageService;
use Illuminate\Http\Request;
use Throwable;

class ProjectController extends Controller
{
    // Menampilkan seluruh proyek milik user yang login
    public function index(Request $request)
    {
        $projects = $request->user()
            ->projects()
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Daftar proyek berhasil diambil.',
            'data' => $projects,
        ]);
    }

    // Membuat proyek baru
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $project = $request->user()->projects()->create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'status' => 'active',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Proyek berhasil dibuat.',
            'data' => $project,
        ], 201);
    }

    // Menampilkan detail proyek
    public function show(Request $request, Project $project)
    {
        $this->authorizeProject($request, $project);

        return response()->json([
            'success' => true,
            'message' => 'Detail proyek berhasil diambil.',
            'data' => $project,
        ]);
    }

    // Memperbarui proyek
    public function update(Request $request, Project $project)
    {
        $this->authorizeProject($request, $project);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', 'required', 'in:active,archived'],
        ]);

        $project->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Proyek berhasil diperbarui.',
            'data' => $project->fresh(),
        ]);
    }

    // Menghapus proyek
    public function destroy(
        Request $request,
        Project $project,
        ProjectFileStorageService $fileStorage,
    ) {
        $this->authorizeProject($request, $project);

        try {
            $cleanupPending = $fileStorage->deleteProject($project);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'success' => false,
                'message' => 'Proyek belum dapat dihapus. Data tetap dipertahankan.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'cleanup_pending' => $cleanupPending,
            'message' => $cleanupPending
                ? 'Proyek dihapus; pembersihan storage privat masih tertunda.'
                : 'Proyek berhasil dihapus.',
        ]);
    }

    // Memastikan proyek milik user yang sedang login
    private function authorizeProject(Request $request, Project $project): void
    {
        abort_unless(
            $project->user_id === $request->user()->id,
            403,
            'Kamu tidak memiliki akses ke proyek ini.'
        );
    }
}
