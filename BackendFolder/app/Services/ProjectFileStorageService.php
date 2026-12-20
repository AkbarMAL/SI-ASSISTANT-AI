<?php

namespace App\Services;

use App\Jobs\PurgeQuarantinedProjectFile;
use App\Models\Project;
use App\Models\ProjectFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class ProjectFileStorageService
{
    private const PRIVATE_DISK = 'local';

    public function store(Project $project, UploadedFile $uploadedFile, string $displayName): ProjectFile
    {
        $extension = Str::lower($uploadedFile->getClientOriginalExtension());
        $storedName = Str::uuid().'.'.$extension;
        $directory = 'projects/'.$project->id;
        $storedPath = $uploadedFile->storeAs($directory, $storedName, self::PRIVATE_DISK);

        if (! is_string($storedPath) || $storedPath === '') {
            throw new RuntimeException('The uploaded file could not be stored.');
        }

        try {
            return DB::transaction(fn (): ProjectFile => $project->files()->create([
                'file_name' => $displayName,
                'file_path' => $storedPath,
                'mime_type' => $uploadedFile->getMimeType() ?: 'application/octet-stream',
                'file_size' => (int) $uploadedFile->getSize(),
                'processing_status' => 'pending',
            ]));
        } catch (Throwable $exception) {
            $disk = Storage::disk(self::PRIVATE_DISK);

            if ($disk->exists($storedPath) && ! $disk->delete($storedPath)) {
                $quarantinePath = $this->quarantinePath();
                $quarantined = $disk->move($storedPath, $quarantinePath);

                Log::critical('A project upload could not be rolled back after its database write failed.', [
                    'project_id' => $project->id,
                    'quarantine_path' => $quarantined ? $quarantinePath : null,
                ]);
            }

            throw $exception;
        }
    }

    /**
     * Remove one file record and its private storage object.
     * Returns true when physical cleanup remains pending in private quarantine.
     */
    public function deleteFile(ProjectFile $projectFile): bool
    {
        return $this->deleteRecords(collect([$projectFile]), fn () => $projectFile->delete());
    }

    /**
     * Remove a project and its file records, keeping storage and database changes coordinated.
     */
    public function deleteProject(Project $project): bool
    {
        return $this->deleteRecords($project->files()->get(), fn () => $project->delete());
    }

    /**
     * @param  iterable<ProjectFile>  $projectFiles
     * @param  callable(): mixed  $deleteRecords
     */
    private function deleteRecords(iterable $projectFiles, callable $deleteRecords): bool
    {
        $stagedFiles = $this->stageFiles($projectFiles);

        try {
            DB::transaction($deleteRecords);
        } catch (Throwable $exception) {
            $this->restoreFiles($stagedFiles);

            throw $exception;
        }

        return $this->purgeStagedFiles($stagedFiles);
    }

    /**
     * @param  iterable<ProjectFile>  $projectFiles
     * @return array<int, array{project_file_id: int, original_path: string, quarantine_path: string}>
     */
    private function stageFiles(iterable $projectFiles): array
    {
        $disk = Storage::disk(self::PRIVATE_DISK);
        $stagedFiles = [];

        try {
            foreach ($projectFiles as $projectFile) {
                if (! $disk->exists($projectFile->file_path)) {
                    continue;
                }

                $quarantinePath = $this->quarantinePath();

                if (! $disk->move($projectFile->file_path, $quarantinePath)) {
                    throw new RuntimeException('A project file could not be prepared for deletion.');
                }

                $stagedFiles[] = [
                    'project_file_id' => $projectFile->id,
                    'original_path' => $projectFile->file_path,
                    'quarantine_path' => $quarantinePath,
                ];
            }
        } catch (Throwable $exception) {
            $this->restoreFiles($stagedFiles);

            throw $exception;
        }

        return $stagedFiles;
    }

    /**
     * @param  array<int, array{project_file_id: int, original_path: string, quarantine_path: string}>  $stagedFiles
     */
    private function restoreFiles(array $stagedFiles): void
    {
        $disk = Storage::disk(self::PRIVATE_DISK);

        foreach (array_reverse($stagedFiles) as $stagedFile) {
            if ($disk->exists($stagedFile['quarantine_path']) && ! $disk->move(
                $stagedFile['quarantine_path'],
                $stagedFile['original_path'],
            )) {
                Log::critical('A project file could not be restored after a failed database deletion.', [
                    'project_file_id' => $stagedFile['project_file_id'],
                    'quarantine_path' => $stagedFile['quarantine_path'],
                ]);
            }
        }
    }

    /**
     * @param  array<int, array{project_file_id: int, original_path: string, quarantine_path: string}>  $stagedFiles
     */
    private function purgeStagedFiles(array $stagedFiles): bool
    {
        $disk = Storage::disk(self::PRIVATE_DISK);
        $cleanupPending = false;

        foreach ($stagedFiles as $stagedFile) {
            if ($disk->exists($stagedFile['quarantine_path']) && ! $disk->delete($stagedFile['quarantine_path'])) {
                $cleanupPending = true;

                Log::error('A deleted project file remains in private quarantine and needs cleanup.', [
                    'project_file_id' => $stagedFile['project_file_id'],
                    'quarantine_path' => $stagedFile['quarantine_path'],
                ]);

                try {
                    PurgeQuarantinedProjectFile::dispatch($stagedFile['quarantine_path'])->afterCommit();
                } catch (Throwable $exception) {
                    Log::critical('A cleanup retry could not be queued for a quarantined project file.', [
                        'project_file_id' => $stagedFile['project_file_id'],
                        'quarantine_path' => $stagedFile['quarantine_path'],
                        'exception' => $exception->getMessage(),
                    ]);
                }
            }
        }

        return $cleanupPending;
    }

    private function quarantinePath(): string
    {
        return '.project-file-trash/'.Str::uuid();
    }
}
