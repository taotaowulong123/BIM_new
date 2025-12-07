import { EventDispatcher } from "./EventDispatcher";


export enum HOLD_EVENT_TYPE {
	HOLD_START = 'holdStart',
	HOLD_END = 'holdEnd',
	HOLDING = 'holding',
}

export class Hold extends EventDispatcher {

	holdIntervalDelay?: number;
	protected _enabled: boolean = true;
	protected _holding: boolean = false;
	protected _intervalId: number = - 1;
	protected _deltaTime: number = 0;
	protected _elapsedTime: number = 0;
	protected _lastTime: number = 0;

	constructor( holdIntervalDelay?: number ) {

		super();
		this.holdIntervalDelay = holdIntervalDelay;

	}

	get enabled(): boolean {

		return this._enabled;

	}

	set enabled( enabled: boolean ) {

		if ( this._enabled === enabled ) return;

		this._enabled = enabled;

		if ( ! this._enabled ) this._holdEnd();

	}

	get holding(): boolean {

		return this._holding;

	}

	protected _holdStart = ( event?: Event ) => {

		if ( ! this._enabled ) return;
		if ( this._holding ) return;

		this._deltaTime = 0;
		this._elapsedTime = 0;
		this._lastTime = performance.now();

		this.dispatchEvent( {
			type: HOLD_EVENT_TYPE.HOLD_START,
			deltaTime: this._deltaTime,
			elapsedTime: this._elapsedTime,
			originalEvent: event,
		} );

		this._holding = true;

		const cb = () => {

			this._intervalId = !! this.holdIntervalDelay ?
				window.setTimeout( cb, this.holdIntervalDelay ) :
				window.requestAnimationFrame( cb );

			const now = performance.now();
			this._deltaTime = now - this._lastTime;
			this._elapsedTime += this._deltaTime;
			this._lastTime = performance.now();

			this.dispatchEvent( {
				type: HOLD_EVENT_TYPE.HOLDING,
				deltaTime: this._deltaTime,
				elapsedTime: this._elapsedTime,
				originalEvent: event
			} );

		};

		this._intervalId = !! this.holdIntervalDelay ?
			window.setTimeout( cb, this.holdIntervalDelay ) :
			window.requestAnimationFrame( cb );

	}

	protected _holdEnd = ( event?: Event ) => {

		if ( ! this._enabled ) return;
		if ( ! this._holding ) return;

		const now = performance.now();
		this._deltaTime = now - this._lastTime;
		this._elapsedTime += this._deltaTime;
		this._lastTime = performance.now();

		this.dispatchEvent( {
			type: HOLD_EVENT_TYPE.HOLD_END,
			deltaTime: this._deltaTime,
			elapsedTime: this._elapsedTime,
			originalEvent: event,
		} );

		window.clearTimeout( this._intervalId );
		window.cancelAnimationFrame( this._intervalId );
		this._holding = false;

	};

}

export class ElementHold extends Hold {

	constructor( element: HTMLElement, holdIntervalDelay?: number ) {

		super( holdIntervalDelay );

		this._holdStart = this._holdStart.bind( this );
		this._holdEnd = this._holdEnd.bind( this );

		const onPointerDown = this._holdStart;
		const onPointerUp = this._holdEnd;

		element.addEventListener( 'mousedown', onPointerDown );
		document.addEventListener( 'mouseup', onPointerUp );
		//window.addEventListener( 'blur', this._holdEnd );

	}

}


// // https://www.w3.org/TR/uievents-code/#keyboard-key-codes
// type WritingSystemKeys = 'Backquote' | 'Backslash' | 'Backspace' | 'BracketLeft' | 'BracketRight' | 'Comma' | 'Digit0' | 'Digit1' | 'Digit2' | 'Digit3' | 'Digit4' | 'Digit5' | 'Digit6' | 'Digit7' | 'Digit8' | 'Digit9' | 'Equal' | 'IntlBackslash' | 'IntlRo' | 'IntlYen' | 'KeyA' | 'KeyB' | 'KeyC' | 'KeyD' | 'KeyE' | 'KeyF' | 'KeyG' | 'KeyH' | 'KeyI' | 'KeyJ' | 'KeyK' | 'KeyL' | 'KeyM' | 'KeyN' | 'KeyO' | 'KeyP' | 'KeyQ' | 'KeyR' | 'KeyS' | 'KeyT' | 'KeyU' | 'KeyV' | 'KeyW' | 'KeyX' | 'KeyY' | 'KeyZ' | 'Minus' | 'Period' | 'Quote' | 'Semicolon' | 'Slash';
// type FunctionalKeys = 'AltLeft' | 'AltRight' | 'CapsLock' | 'ContextMenu' | 'ControlLeft' | 'ControlRight' | 'Enter' | 'MetaLeft' | 'MetaRight' | 'ShiftLeft' | 'ShiftRight' | 'Space' | 'Tab';
// type CJKFunctionalKeys = 'Convert' | 'KanaMode' | 'Lang1' | 'Lang2' | 'Lang3' | 'Lang4' | 'Lang5' | 'NonConvert';
// type ControlPadKeys = 'Delete' | 'End' | 'Help' | 'Home' | 'Insert' | 'PageDown' | 'PageUp';
// type AllowKeys = 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'ArrowUp';
// type NumPadKeys = 'NumLock' | 'Numpad0' | 'Numpad1' | 'Numpad2' | 'Numpad3' | 'Numpad4' | 'Numpad5' | 'Numpad6' | 'Numpad7' | 'Numpad8' | 'Numpad9' | 'NumpadAdd' | 'NumpadBackspace' | 'NumpadClear' | 'NumpadClearEntry' | 'NumpadComma' | 'NumpadDecimal' | 'NumpadDivide' | 'NumpadEnter' | 'NumpadEqual' | 'NumpadHash' | 'NumpadMemoryAdd' | 'NumpadMemoryClear' | 'NumpadMemoryRecall' | 'NumpadMemoryStore' | 'NumpadMemorySubtract' | 'NumpadMultiply' | 'NumpadParenLeft' | 'NumpadParenRight' | 'NumpadStar' | 'NumpadSubtract';
// type FunctionKeys = 'Escape' | 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6' | 'F7' | 'F8' | 'F9' | 'F10' | 'F11' | 'F12' | 'Fn' | 'FnLock' | 'PrintScreen' | 'ScrollLock' | 'Pause';
// type MediaKeys =  'BrowserBack' | 'BrowserFavorites' | 'BrowserForward' | 'BrowserHome' | 'BrowserRefresh' | 'BrowserSearch' | 'BrowserStop' | 'Eject' | 'LaunchApp1' | 'LaunchApp2' | 'LaunchMail' | 'MediaPlayPause' | 'MediaSelect' | 'MediaStop' | 'MediaTrackNext' | 'MediaTrackPrevious' | 'Power' | 'Sleep' | 'AudioVolumeDown' | 'AudioVolumeMute' | 'AudioVolumeUp' | 'WakeUp';
// type KeyboardEventCode = WritingSystemKeys | FunctionalKeys | CJKFunctionalKeys | ControlPadKeys | AllowKeys | NumPadKeys | FunctionKeys | MediaKeys;


export class KeyboardKeyHold extends Hold {

	constructor( code: string, holdIntervalDelay?: number ) {


		if ( typeof code !== 'string' ) {

			console.error( 'KeyboardKeyHold: the first argument has to be a KeyboardEvent.code string.' );
			return;

		}

		super( holdIntervalDelay );

		this._holdStart = this._holdStart.bind( this );
		this._holdEnd = this._holdEnd.bind( this );

		const onKeydown = ( event: KeyboardEvent ) => {

			if ( isInputEvent( event ) ) return;
			if ( event.code !== code ) return;

			this._holdStart( event );

		};

		const onKeyup = ( event: KeyboardEvent ) => {

			if ( event.code !== code ) return;

			this._holdEnd( event );

		};

		document.addEventListener( 'keydown', onKeydown );
		document.addEventListener( 'keyup', onKeyup );
		//window.addEventListener( 'blur', this._holdEnd );

	}

}

function isInputEvent( event: KeyboardEvent ) {

	const target = event.target as HTMLElement;

	return (
		target.tagName === 'INPUT' ||
		target.tagName === 'SELECT' ||
		target.tagName === 'TEXTAREA' ||
		target.isContentEditable
	);

}