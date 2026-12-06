<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::get('/health', function () {
    return response()->json([
        'success' => true,
        'application' => 'SI Assistant AI',
        'message' => 'Backend API is running',
        'version' => '1.0.0'
    ]);
});