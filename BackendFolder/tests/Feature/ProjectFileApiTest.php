<?php

namespace Tests\Feature;

use App\Models\ProjectFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProjectFileApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_upload_a_supported_file_and_only_safe_metadata_is_returned(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $otherProject = $owner->projects()->create(['name' => 'Another project']);
        $file = UploadedFile::fake()->createWithContent('interview.txt', 'Interview transcript');

        $response = $this->actingAs($owner)->post(
            "/api/projects/{$project->id}/files",
            [
                'file' => $file,
                'project_id' => $otherProject->id,
                'user_id' => 999999,
            ],
            ['Accept' => 'application/json'],
        );

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.file_name', 'interview.txt')
            ->assertJsonPath('data.processing_status', 'pending')
            ->assertJsonMissingPath('data.file_path')
            ->assertJsonMissingPath('data.project_id');

        $projectFile = ProjectFile::query()->firstOrFail();
        $this->assertSame($project->id, $projectFile->project_id);
        $this->assertSame('pending', $projectFile->processing_status);
        Storage::disk('local')->assertExists($projectFile->file_path);
    }

    public function test_upload_rejects_an_unsupported_extension_without_saving_a_file(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $file = UploadedFile::fake()->createWithContent('payload.exe', 'not an allowed document');

        $this->actingAs($owner)->post(
            "/api/projects/{$project->id}/files",
            ['file' => $file],
            ['Accept' => 'application/json'],
        )->assertUnprocessable()
            ->assertJsonValidationErrors('file');

        $this->assertDatabaseCount('project_files', 0);
        Storage::disk('local')->assertEmpty();
    }

    public function test_upload_requires_a_file(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);

        $this->actingAs($owner)
            ->postJson("/api/projects/{$project->id}/files", [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file');

        $this->assertDatabaseCount('project_files', 0);
    }

    public function test_owner_can_upload_a_pdf_file(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $file = UploadedFile::fake()->createWithContent(
            'research.pdf',
            "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n",
        );

        $response = $this->actingAs($owner)->post(
            "/api/projects/{$project->id}/files",
            ['file' => $file],
            ['Accept' => 'application/json'],
        );

        $response->assertCreated()
            ->assertJsonPath('data.file_name', 'research.pdf')
            ->assertJsonPath('data.mime_type', 'application/pdf');

        $storedFile = ProjectFile::query()->firstOrFail();
        Storage::disk('local')->assertExists($storedFile->file_path);
    }

    public function test_owner_can_upload_a_docx_file(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $file = $this->makeDocxUpload();

        $response = $this->actingAs($owner)->post(
            "/api/projects/{$project->id}/files",
            ['file' => $file],
            ['Accept' => 'application/json'],
        );

        $response->assertCreated()
            ->assertJsonPath('data.file_name', 'research.docx')
            ->assertJsonPath(
                'data.mime_type',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            );

        $storedFile = ProjectFile::query()->firstOrFail();
        Storage::disk('local')->assertExists($storedFile->file_path);
    }

    public function test_upload_rejects_a_file_above_the_size_limit(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $file = UploadedFile::fake()->create('large.txt', 20481, 'text/plain');

        $this->actingAs($owner)->post(
            "/api/projects/{$project->id}/files",
            ['file' => $file],
            ['Accept' => 'application/json'],
        )->assertUnprocessable()
            ->assertJsonValidationErrors('file');

        $this->assertDatabaseCount('project_files', 0);
        Storage::disk('local')->assertEmpty();
    }

    public function test_file_listing_is_scoped_to_the_requested_project_and_omits_storage_paths(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $otherProject = $owner->projects()->create(['name' => 'Another project']);
        $visibleFile = $project->files()->create([
            'file_name' => 'notes.txt',
            'file_path' => 'projects/'.$project->id.'/visible.txt',
            'mime_type' => 'text/plain',
            'file_size' => 12,
            'processing_status' => 'pending',
        ]);
        $otherFile = $otherProject->files()->create([
            'file_name' => 'private.txt',
            'file_path' => 'projects/'.$otherProject->id.'/private.txt',
            'mime_type' => 'text/plain',
            'file_size' => 13,
            'processing_status' => 'completed',
        ]);

        $this->actingAs($owner)
            ->getJson("/api/projects/{$project->id}/files")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $visibleFile->id)
            ->assertJsonMissing(['id' => $otherFile->id])
            ->assertJsonMissingPath('data.0.file_path');
    }

    public function test_owner_can_view_metadata_and_download_file_as_an_attachment(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $path = 'projects/'.$project->id.'/private-notes.txt';
        Storage::disk('local')->put($path, 'Private transcript');
        $projectFile = $project->files()->create([
            'file_name' => 'interview.txt',
            'file_path' => $path,
            'mime_type' => 'text/plain',
            'file_size' => 18,
            'processing_status' => 'completed',
        ]);

        $this->actingAs($owner)
            ->getJson("/api/projects/{$project->id}/files/{$projectFile->id}")
            ->assertOk()
            ->assertJsonPath('data.file_name', 'interview.txt')
            ->assertJsonPath('data.file_size', 18)
            ->assertJsonMissingPath('data.file_path');

        $this->actingAs($owner)
            ->get("/api/projects/{$project->id}/files/{$projectFile->id}/download")
            ->assertOk()
            ->assertDownload('interview.txt')
            ->assertHeader('Content-Type', 'text/plain; charset=utf-8')
            ->assertStreamedContent('Private transcript');
    }

    public function test_file_deletion_removes_database_record_and_private_storage_object(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Research project']);
        $path = 'projects/'.$project->id.'/to-delete.txt';
        Storage::disk('local')->put($path, 'Private content');
        $projectFile = $project->files()->create([
            'file_name' => 'to-delete.txt',
            'file_path' => $path,
            'mime_type' => 'text/plain',
            'file_size' => 15,
            'processing_status' => 'pending',
        ]);

        $this->actingAs($owner)
            ->deleteJson("/api/projects/{$project->id}/files/{$projectFile->id}")
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('cleanup_pending', false);

        $this->assertDatabaseMissing('project_files', ['id' => $projectFile->id]);
        Storage::disk('local')->assertMissing($path);
        Storage::disk('local')->assertDirectoryEmpty('.project-file-trash');
    }

    public function test_user_cannot_access_a_different_users_project_files(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Private project']);
        $path = 'projects/'.$project->id.'/private.txt';
        Storage::disk('local')->put($path, 'Private content');
        $projectFile = $project->files()->create([
            'file_name' => 'private.txt',
            'file_path' => $path,
            'mime_type' => 'text/plain',
            'file_size' => 15,
            'processing_status' => 'pending',
        ]);

        $this->actingAs($otherUser)
            ->getJson("/api/projects/{$project->id}/files")
            ->assertForbidden();

        $this->actingAs($otherUser)
            ->post("/api/projects/{$project->id}/files", [
                'file' => UploadedFile::fake()->createWithContent('new.txt', 'content'),
            ], ['Accept' => 'application/json'])
            ->assertForbidden();

        $this->actingAs($otherUser)
            ->getJson("/api/projects/{$project->id}/files/{$projectFile->id}")
            ->assertForbidden();

        $this->actingAs($otherUser)
            ->get("/api/projects/{$project->id}/files/{$projectFile->id}/download")
            ->assertForbidden();

        $this->actingAs($otherUser)
            ->deleteJson("/api/projects/{$project->id}/files/{$projectFile->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('project_files', ['id' => $projectFile->id]);
        Storage::disk('local')->assertExists($path);
    }

    public function test_file_must_belong_to_the_project_in_the_route(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'First project']);
        $anotherProject = $owner->projects()->create(['name' => 'Second project']);
        $path = 'projects/'.$anotherProject->id.'/notes.txt';
        Storage::disk('local')->put($path, 'Private notes');
        $projectFile = $anotherProject->files()->create([
            'file_name' => 'notes.txt',
            'file_path' => $path,
            'mime_type' => 'text/plain',
            'file_size' => 13,
            'processing_status' => 'pending',
        ]);

        $this->actingAs($owner)
            ->getJson("/api/projects/{$project->id}/files/{$projectFile->id}")
            ->assertNotFound();

        $this->actingAs($owner)
            ->deleteJson("/api/projects/{$project->id}/files/{$projectFile->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('project_files', ['id' => $projectFile->id]);
        Storage::disk('local')->assertExists($path);
    }

    public function test_file_routes_require_authentication(): void
    {
        $this->getJson('/api/projects/1/files')->assertUnauthorized();
    }

    private function makeDocxUpload(): UploadedFile
    {
        $path = sys_get_temp_dir().DIRECTORY_SEPARATOR.'project-file-'.bin2hex(random_bytes(8)).'.docx';
        $archive = new \PharData($path, 0, null, \Phar::ZIP);
        $archive->addFromString(
            '[Content_Types].xml',
            '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        );
        $archive->addFromString(
            '_rels/.rels',
            '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        );
        $archive->addFromString(
            'word/document.xml',
            '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Fixture document</w:t></w:r></w:p><w:sectPr/></w:body></w:document>',
        );
        unset($archive);

        try {
            $contents = file_get_contents($path);
        } finally {
            unlink($path);
        }

        if (! is_string($contents)) {
            throw new \RuntimeException('Could not read the generated DOCX fixture.');
        }

        return UploadedFile::fake()->createWithContent('research.docx', $contents);
    }
}
