<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectFile;
use App\Services\ProjectFileStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ProjectFileController extends Controller
{
    private const MAX_FILE_SIZE_KB = 20480;

    private const ALLOWED_EXTENSIONS = [
        'pdf', 'txt', 'md', 'csv', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'rtf',
    ];

    private const TEXT_EXTENSIONS = ['txt', 'md', 'csv'];

    public function index(Request $request, Project $project): JsonResponse
    {
        $this->authorizeProject($request, $project);

        $files = $project->files()
            ->latest()
            ->get()
            ->map(fn (ProjectFile $projectFile): array => $this->fileMetadata($projectFile));

        return response()->json([
            'success' => true,
            'message' => 'Daftar file proyek berhasil diambil.',
            'data' => $files,
        ]);
    }

    public function store(
        Request $request,
        Project $project,
        ProjectFileStorageService $fileStorage,
    ): JsonResponse {
        $this->authorizeProject($request, $project);

        $validated = $request->validate([
            'file' => [
                'required',
                'file',
                'max:'.self::MAX_FILE_SIZE_KB,
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! $value instanceof UploadedFile || ! $value->isValid()) {
                        $fail('File yang diunggah tidak valid.');

                        return;
                    }

                    $extension = Str::lower($value->getClientOriginalExtension());
                    $mimeType = $value->getMimeType();

                    if (! in_array($extension, self::ALLOWED_EXTENSIONS, true)) {
                        $fail('Tipe file ini tidak didukung.');

                        return;
                    }

                    if (in_array($extension, self::TEXT_EXTENSIONS, true)) {
                        if (! in_array($mimeType, ['text/plain', 'text/markdown', 'text/csv', 'application/csv'], true)) {
                            $fail('Isi file tidak sesuai dengan ekstensi teks yang dipilih.');
                        }

                        return;
                    }

                    if (Str::lower((string) $value->guessExtension()) !== $extension) {
                        $fail('Isi file tidak sesuai dengan ekstensi yang dipilih.');
                    }
                },
            ],
        ]);

        /** @var UploadedFile $uploadedFile */
        $uploadedFile = $validated['file'];

        try {
            $projectFile = $fileStorage->store(
                $project,
                $uploadedFile,
                $this->safeDisplayName($uploadedFile),
            );
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'success' => false,
                'message' => 'File tidak dapat disimpan. Silakan coba lagi.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'File berhasil diunggah.',
            'data' => $this->fileMetadata($projectFile),
        ], 201);
    }

    public function show(Request $request, Project $project, ProjectFile $projectFile): JsonResponse
    {
        $this->authorizeProject($request, $project);
        $this->authorizeFileBelongsToProject($project, $projectFile);

        return response()->json([
            'success' => true,
            'message' => 'Metadata file berhasil diambil.',
            'data' => $this->fileMetadata($projectFile),
        ]);
    }

    public function download(
        Request $request,
        Project $project,
        ProjectFile $projectFile,
    ): StreamedResponse|JsonResponse {
        $this->authorizeProject($request, $project);
        $this->authorizeFileBelongsToProject($project, $projectFile);

        $disk = Storage::disk('local');

        if (! $disk->exists($projectFile->file_path)) {
            return response()->json([
                'success' => false,
                'message' => 'File fisik tidak ditemukan.',
            ], 404);
        }

        return $disk->download($projectFile->file_path, $projectFile->file_name, [
            'Content-Type' => $projectFile->mime_type,
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function destroy(
        Request $request,
        Project $project,
        ProjectFile $projectFile,
        ProjectFileStorageService $fileStorage,
    ): JsonResponse {
        $this->authorizeProject($request, $project);
        $this->authorizeFileBelongsToProject($project, $projectFile);

        try {
            $cleanupPending = $fileStorage->deleteFile($projectFile);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'success' => false,
                'message' => 'File belum dapat dihapus. Data tetap dipertahankan.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'cleanup_pending' => $cleanupPending,
            'message' => $cleanupPending
                ? 'File dihapus dari proyek; pembersihan storage privat masih tertunda.'
                : 'File berhasil dihapus.',
        ]);
    }

    /** @return array<string, int|string|null> */
    private function fileMetadata(ProjectFile $projectFile): array
    {
        return [
            'id' => $projectFile->id,
            'file_name' => $projectFile->file_name,
            'mime_type' => $projectFile->mime_type,
            'file_size' => $projectFile->file_size,
            'processing_status' => $projectFile->processing_status,
            'created_at' => $projectFile->created_at?->toISOString(),
            'updated_at' => $projectFile->updated_at?->toISOString(),
        ];
    }

    private function safeDisplayName(UploadedFile $uploadedFile): string
    {
        $name = str_replace('\\', '/', $uploadedFile->getClientOriginalName());
        $name = basename($name);
        $name = preg_replace('/[\x00-\x1F\x7F]/u', '', $name) ?? '';
        $name = trim($name, " .\t\n\r\0\x0B");

        if ($name === '') {
            $name = 'uploaded-file.'.Str::lower($uploadedFile->getClientOriginalExtension());
        }

        return mb_substr($name, 0, 255);
    }

    private function authorizeProject(Request $request, Project $project): void
    {
        abort_unless(
            $project->user_id === $request->user()->id,
            403,
            'Kamu tidak memiliki akses ke proyek ini.',
        );
    }

    private function authorizeFileBelongsToProject(Project $project, ProjectFile $projectFile): void
    {
        abort_unless(
            $projectFile->project_id === $project->id,
            404,
            'File tidak ditemukan dalam proyek ini.',
        );
    }
}
