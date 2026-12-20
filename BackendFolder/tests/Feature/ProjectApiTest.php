<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProjectApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_index_only_returns_projects_owned_by_the_authenticated_user(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $ownedProject = $owner->projects()->create(['name' => 'Owned project']);
        $otherUser->projects()->create(['name' => 'Private project']);

        $this->actingAs($owner)
            ->getJson('/api/projects')
            ->assertOk()
            ->assertJsonPath('data.0.id', $ownedProject->id)
            ->assertJsonCount(1, 'data');
    }

    public function test_project_can_be_created_without_accepting_a_user_id_from_the_client(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $this->actingAs($owner)
            ->postJson('/api/projects', [
                'name' => 'New workspace',
                'description' => 'Project description',
                'user_id' => $otherUser->id,
            ])
            ->assertCreated()
            ->assertJsonPath('data.user_id', $owner->id)
            ->assertJsonPath('data.status', 'active');

        $this->assertDatabaseHas('projects', [
            'name' => 'New workspace',
            'user_id' => $owner->id,
        ]);
    }

    public function test_owner_can_view_and_update_a_project(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Before update']);

        $this->actingAs($owner)
            ->getJson("/api/projects/{$project->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $project->id);

        $this->actingAs($owner)
            ->patchJson("/api/projects/{$project->id}", [
                'name' => 'After update',
                'description' => 'Updated description',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'After update');
    }

    public function test_owner_can_archive_and_reactivate_a_project(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Lifecycle project']);

        $this->actingAs($owner)
            ->patchJson("/api/projects/{$project->id}", ['status' => 'archived'])
            ->assertOk()
            ->assertJsonPath('data.status', 'archived');

        $this->actingAs($owner)
            ->putJson("/api/projects/{$project->id}", ['status' => 'active'])
            ->assertOk()
            ->assertJsonPath('data.status', 'active');
    }

    public function test_project_routes_reject_access_to_another_users_project(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Private project']);

        $this->actingAs($otherUser)
            ->getJson("/api/projects/{$project->id}")
            ->assertForbidden();

        $this->actingAs($otherUser)
            ->patchJson("/api/projects/{$project->id}", ['name' => 'Unauthorized update'])
            ->assertForbidden();

        $this->actingAs($otherUser)
            ->deleteJson("/api/projects/{$project->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('projects', ['id' => $project->id, 'user_id' => $owner->id]);
    }

    public function test_owner_can_delete_a_project(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Project to delete']);

        $this->actingAs($owner)
            ->deleteJson("/api/projects/{$project->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('projects', ['id' => $project->id]);
    }

    public function test_project_deletion_removes_private_files_with_cascaded_file_records(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Project with files']);
        $path = 'projects/'.$project->id.'/research.txt';
        Storage::disk('local')->put($path, 'Project material');
        $projectFile = $project->files()->create([
            'file_name' => 'research.txt',
            'file_path' => $path,
            'mime_type' => 'text/plain',
            'file_size' => 16,
            'processing_status' => 'pending',
        ]);

        $this->actingAs($owner)
            ->deleteJson("/api/projects/{$project->id}")
            ->assertOk()
            ->assertJsonPath('cleanup_pending', false);

        $this->assertDatabaseMissing('projects', ['id' => $project->id]);
        $this->assertDatabaseMissing('project_files', ['id' => $projectFile->id]);
        Storage::disk('local')->assertMissing($path);
        Storage::disk('local')->assertDirectoryEmpty('.project-file-trash');
    }

    public function test_project_routes_require_authentication(): void
    {
        $this->getJson('/api/projects')->assertUnauthorized();
    }
}
