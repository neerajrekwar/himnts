"use client";

import Image from "next/image";
import { Card, Button } from "@heroui/react";

export function HomeProducts() {
  return (
    <div className="m-auto max-w-6xl gap-4 grid grid-cols-12 grid-rows-2 py-8">
      <Card className="relative overflow-hidden p-0 col-span-12 sm:col-span-4 h-[300px]">
        <Card.Header className="absolute backdrop-blur-sm z-10 top-0 left-0 right-0 flex-col items-start p-4">
          <p className="text-xs text-white/70 uppercase font-bold">
            What to watch
          </p>
          <Card.Title className="text-white font-medium text-lg">
            Stream the Acme event
          </Card.Title>
        </Card.Header>
        <Image
          alt="Card background"
          className="z-0 object-cover"
          fill
          referrerPolicy="no-referrer"
          src="https://images.unsplash.com/photo-1504196606672-aef5c9cefc92?q=80&w=1469&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        />
      </Card>
      <Card className="relative overflow-hidden p-0 col-span-12 sm:col-span-4 h-[300px]">
        <Card.Header className="absolute z-10 top-0 left-0 right-0 flex-col items-start backdrop-blur-sm p-4">
          <p className="text-xs text-white/70 uppercase font-bold">
            Plant a tree
          </p>
          <Card.Title className="text-white font-medium text-lg">
            Contribute to the planet
          </Card.Title>
        </Card.Header>
        <Image
          alt="Card background"
          className="z-0 object-cover"
          fill
          referrerPolicy="no-referrer"
          src="https://images.unsplash.com/photo-1555276831-f5996bfbb1cc?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        />
      </Card>
      <Card className="relative overflow-hidden p-0 col-span-12 sm:col-span-4 h-[300px]">
        <Card.Header className="absolute z-10 top-0 left-0 right-0 flex-col items-start backdrop-blur-sm p-4">
          <p className="text-xs text-white/70 uppercase font-bold">
            Supercharged
          </p>
          <Card.Title className="text-white font-medium text-lg">
            Creates beauty like a beast
          </Card.Title>
        </Card.Header>
        <Image
          alt="Card background"
          className="z-0 object-cover"
          fill
          referrerPolicy="no-referrer"
          src="https://images.unsplash.com/photo-1521472386493-d57e3bfc3ef3?q=80&w=1441&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        />
      </Card>
      <Card className="relative overflow-hidden p-0 w-full h-[300px] col-span-12 sm:col-span-5">
        <Card.Header className="absolute z-10 top-0 left-0 right-0 flex-col items-start backdrop-blur-sm p-4">
          <p className="text-xs text-white/70 uppercase font-bold">New</p>
          <Card.Title className="text-black font-medium text-2xl">
            Acme camera
          </Card.Title>
        </Card.Header>
        <Image
          alt="Card example background"
          className="z-0 scale-125 -translate-y-6 object-cover"
          fill
          referrerPolicy="no-referrer"
          src="https://images.unsplash.com/photo-1602631985686-1bb0e6a8696e?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        />
        <Card.Footer className="absolute bg-white/30 backdrop-blur-md bottom-0 left-0 right-0 border-t border-zinc-100/50 z-10 flex items-center justify-between p-3">
          <div>
            <p className="text-black text-xs">Available soon.</p>
            <p className="text-black text-xs">Get notified.</p>
          </div>
          <Button className="text-xs" size="sm" variant="primary">
            Notify Me
          </Button>
        </Card.Footer>
      </Card>
      <Card className="relative overflow-hidden p-0 w-full h-[300px] col-span-12 sm:col-span-7">
        <Card.Header className="absolute z-10 top-0 left-0 right-0 flex-col items-start backdrop-blur-sm p-4">
          <p className="text-xs text-white/70 uppercase font-bold">
            Your day your way
          </p>
          <Card.Title className="text-white/90 font-medium text-xl">
            Your checklist for better sleep
          </Card.Title>
        </Card.Header>
        <Image
          alt="Relaxing app background"
          className="z-0 object-cover"
          fill
          referrerPolicy="no-referrer"
          src="https://images.unsplash.com/photo-1607977166054-ba266c446ba3?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        />
        <Card.Footer className="absolute bg-black/40 backdrop-blur-md bottom-0 left-0 right-0 z-10 border-t border-white/20 flex items-center justify-between p-3">
          <div className="flex flex-grow gap-2 items-center">
            <div className="relative rounded-full w-10 h-10 overflow-hidden bg-black shrink-0">
              <Image
                alt="Balloon showcase icon"
                className="object-cover"
                fill
                referrerPolicy="no-referrer"
                src="https://images.unsplash.com/photo-1504196606672-aef5c9cefc92?q=80&w=200&auto=format&fit=crop"
              />
            </div>
            <div className="flex flex-col">
              <p className="text-xs text-white/80 font-medium">Breathing App</p>
              <p className="text-xs text-white/60">
                Get a good night&apos;s sleep.
              </p>
            </div>
          </div>
          <Button size="sm" variant="secondary">
            Get App
          </Button>
        </Card.Footer>
      </Card>
    </div>
  );
}
