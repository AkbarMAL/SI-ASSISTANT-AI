<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ConversationApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_conversation_routes_require_authentication(): void
    {
        $project = User::factory()->create()->projects()->create(['name' => 'Private project']);
        $conversation = $project->conversations()->create(['title' => 'Private conversation']);

        $this->getJson("/api/projects/{$project->id}/conversations")->assertUnauthorized();
        $this->postJson("/api/projects/{$project->id}/conversations")->assertUnauthorized();
        $this->getJson("/api/projects/{$project->id}/conversations/{$conversation->id}")->assertUnauthorized();
        $this->patchJson("/api/projects/{$project->id}/conversations/{$conversation->id}")->assertUnauthorized();
        $this->deleteJson("/api/projects/{$project->id}/conversations/{$conversation->id}")->assertUnauthorized();
        $this->postJson("/api/projects/{$project->id}/conversations/{$conversation->id}/messages")
            ->assertUnauthorized();
    }

    public function test_conversation_index_is_project_scoped_and_sorted_by_latest_activity(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $otherProject = $owner->projects()->create(['name' => 'Another project']);
        $oldConversation = $project->conversations()->create(['title' => 'Old']);
        $project->conversations()->create(['title' => 'Active']);
        $otherProject->conversations()->create(['title' => 'Excluded']);
        $oldMessage = $oldConversation->messages()->create([
            'role' => 'user',
            'content' => 'Most recent activity preview',
        ]);
        $oldMessage->forceFill(['created_at' => now()->addMinute()])->saveQuietly();

        $this->actingAs($owner)
            ->getJson("/api/projects/{$project->id}/conversations?per_page=1")
            ->assertOk()
            ->assertJsonPath('data.0.id', $oldConversation->id)
            ->assertJsonPath('data.0.latest_message.preview', 'Most recent activity preview')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 1);
    }

    public function test_owner_can_create_conversation_without_accepting_project_id_from_the_client(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $otherProject = $owner->projects()->create(['name' => 'Other project']);

        $response = $this->actingAs($owner)
            ->postJson("/api/projects/{$project->id}/conversations", ['project_id' => $otherProject->id])
            ->assertCreated();

        $this->assertStringStartsWith('Percakapan ', $response->json('data.title'));
        $this->assertDatabaseHas('conversations', [
            'id' => $response->json('data.id'),
            'project_id' => $project->id,
        ]);
    }

    public function test_owner_can_create_conversation_with_a_title(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);

        $this->actingAs($owner)
            ->postJson("/api/projects/{$project->id}/conversations", ['title' => 'Architecture review'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Architecture review');
    }

    public function test_conversation_messages_are_returned_in_stable_chronological_cursor_pages(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $conversation = $project->conversations()->create(['title' => 'Timeline']);
        $first = $conversation->messages()->create(['role' => 'user', 'content' => 'First']);
        $second = $conversation->messages()->create(['role' => 'assistant', 'content' => 'Second']);

        $response = $this->actingAs($owner)
            ->getJson("/api/projects/{$project->id}/conversations/{$conversation->id}?per_page=1")
            ->assertOk()
            ->assertJsonPath('data.messages.data.0.id', $first->id)
            ->assertJsonPath('data.messages.data.0.content', 'First');

        $nextCursor = $response->json('data.messages.meta.next_cursor');

        $this->assertNotNull($nextCursor);

        $query = http_build_query(['per_page' => 1, 'cursor' => $nextCursor]);

        $this->getJson("/api/projects/{$project->id}/conversations/{$conversation->id}?{$query}")
            ->assertOk()
            ->assertJsonPath('data.messages.data.0.id', $second->id)
            ->assertJsonPath('data.messages.data.0.content', 'Second');
    }

    public function test_owner_can_update_conversation_title(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $conversation = $project->conversations()->create(['title' => 'Before']);

        $this->actingAs($owner)
            ->patchJson("/api/projects/{$project->id}/conversations/{$conversation->id}", [
                'title' => 'After',
                'project_id' => 99999,
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'After');

        $this->assertDatabaseHas('conversations', [
            'id' => $conversation->id,
            'project_id' => $project->id,
            'title' => 'After',
        ]);
    }

    public function test_owner_can_delete_conversation_and_cascaded_messages(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $conversation = $project->conversations()->create(['title' => 'To delete']);
        $message = $conversation->messages()->create(['role' => 'user', 'content' => 'Delete with parent']);

        $this->actingAs($owner)
            ->deleteJson("/api/projects/{$project->id}/conversations/{$conversation->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('conversations', ['id' => $conversation->id]);
        $this->assertDatabaseMissing('messages', ['id' => $message->id]);
    }

    public function test_owner_can_persist_user_message_with_same_project_file_attachments(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $conversation = $project->conversations()->create(['title' => 'File context']);
        $projectFile = $project->files()->create([
            'file_name' => 'architecture.pdf',
            'file_path' => 'private/architecture.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 2048,
            'processing_status' => 'completed',
        ]);

        $response = $this->actingAs($owner)
            ->postJson("/api/projects/{$project->id}/conversations/{$conversation->id}/messages", [
                'content' => 'Review this project file.',
                'attachment_ids' => [$projectFile->id],
            ])
            ->assertCreated()
            ->assertJsonPath('data.role', 'user')
            ->assertJsonPath('data.content', 'Review this project file.')
            ->assertJsonPath('data.attachments.0.id', $projectFile->id)
            ->assertJsonMissingPath('data.attachments.0.file_path');

        $this->assertDatabaseHas('messages', [
            'id' => $response->json('data.id'),
            'conversation_id' => $conversation->id,
            'role' => 'user',
        ]);
        $this->assertDatabaseHas('message_attachments', [
            'message_id' => $response->json('data.id'),
            'project_file_id' => $projectFile->id,
        ]);
    }

    public function test_user_cannot_create_an_assistant_message(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $conversation = $project->conversations()->create(['title' => 'Protected role']);

        $this->actingAs($owner)
            ->postJson("/api/projects/{$project->id}/conversations/{$conversation->id}/messages", [
                'content' => 'Impersonated response',
                'role' => 'assistant',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');

        $this->assertDatabaseCount('messages', 0);
    }

    public function test_message_rejects_an_attachment_from_another_project(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Conversation project']);
        $otherProject = $owner->projects()->create(['name' => 'Other project']);
        $conversation = $project->conversations()->create(['title' => 'Attachment scope']);
        $otherProjectFile = $otherProject->files()->create([
            'file_name' => 'private.pdf',
            'file_path' => 'private/private.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 1024,
            'processing_status' => 'pending',
        ]);

        $this->actingAs($owner)
            ->postJson("/api/projects/{$project->id}/conversations/{$conversation->id}/messages", [
                'content' => 'Should reject cross-project file.',
                'attachment_ids' => [$otherProjectFile->id],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('attachment_ids.0');

        $this->assertDatabaseCount('messages', 0);
    }

    public function test_user_cannot_access_another_users_project_conversations(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Private project']);
        $conversation = $project->conversations()->create(['title' => 'Private conversation']);

        $this->actingAs($otherUser)
            ->getJson("/api/projects/{$project->id}/conversations")
            ->assertForbidden();

        $this->actingAs($otherUser)
            ->postJson("/api/projects/{$project->id}/conversations/{$conversation->id}/messages", [
                'content' => 'Unauthorized',
                'role' => 'assistant',
                'attachment_ids' => [99999],
            ])
            ->assertForbidden();

        $this->assertDatabaseCount('messages', 0);
    }

    public function test_conversation_cannot_be_accessed_through_a_different_project_route(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Conversation project']);
        $otherProject = $owner->projects()->create(['name' => 'Route project']);
        $conversation = $project->conversations()->create(['title' => 'Scoped conversation']);

        $this->actingAs($owner)
            ->getJson("/api/projects/{$otherProject->id}/conversations/{$conversation->id}")
            ->assertNotFound();
    }

    public function test_message_requires_non_empty_content(): void
    {
        $owner = User::factory()->create();
        $project = $owner->projects()->create(['name' => 'Owned project']);
        $conversation = $project->conversations()->create(['title' => 'Validation']);

        $this->actingAs($owner)
            ->postJson("/api/projects/{$project->id}/conversations/{$conversation->id}/messages", [
                'content' => ' ',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('content');

        $this->assertDatabaseCount('messages', 0);
    }
}
