<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConversationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'latest_message' => $this->whenLoaded('latestMessage', function (): ?array {
                if ($this->latestMessage === null) {
                    return null;
                }

                return [
                    'id' => $this->latestMessage->id,
                    'role' => $this->latestMessage->role,
                    'preview' => mb_strimwidth($this->latestMessage->content, 0, 240, '…'),
                    'created_at' => $this->latestMessage->created_at?->toISOString(),
                ];
            }),
        ];
    }
}
