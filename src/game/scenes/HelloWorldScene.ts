import Phaser from 'phaser';

export default class HelloWorldScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite & { body: Phaser.Physics.Arcade.Body };
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private stars!: Phaser.Physics.Arcade.Group;
  private bombs!: Phaser.Physics.Arcade.Group;
  private score: number = 0;
  private scoreText!: Phaser.GameObjects.Text;
  private gameOver: boolean = false;
  private lives: number = 3;
  private livesText!: Phaser.GameObjects.Text;
  private gameOverText!: Phaser.GameObjects.Text;
  private restartButton!: Phaser.GameObjects.Text;

  constructor() {
    super('hello-world');
  }

  preload() {
    this.load.image('sky', '/assets/sky.png');
    this.load.image('ground', '/assets/platform.png');
    this.load.image('star', '/assets/star.png');
    this.load.image('bomb', '/assets/bomb.png');
    this.load.spritesheet('dude', '/assets/dude.png', {
      frameWidth: 32,
      frameHeight: 48
    });
  }

  create() {
    this.add.image(400, 300, 'sky');

    this.platforms = this.physics.add.staticGroup();
    this.platforms.create(400, 568, 'ground').setScale(2).refreshBody();
    this.platforms.create(600, 400, 'ground');
    this.platforms.create(50, 250, 'ground');
    this.platforms.create(750, 220, 'ground');

    this.player = this.physics.add.sprite(100, 450, 'dude') as Phaser.Physics.Arcade.Sprite & { body: Phaser.Physics.Arcade.Body };
    this.player.setBounce(0.2);
    this.player.setCollideWorldBounds(true);

    this.anims.create({
      key: 'left',
      frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
      frameRate: 10,
      repeat: -1
    });
    this.anims.create({
      key: 'turn',
      frames: [{ key: 'dude', frame: 4 }],
      frameRate: 20
    });
    this.anims.create({
      key: 'right',
      frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
      frameRate: 10,
      repeat: -1
    });

    this.physics.add.collider(this.player, this.platforms);

    this.cursors = this.input.keyboard!.createCursorKeys();

    this.stars = this.physics.add.group({
      key: 'star',
      repeat: 11,
      setXY: { x: 12, y: 0, stepX: 70 }
    });

    this.stars.children.iterate((child) => {
      const star = child as Phaser.Physics.Arcade.Image;
      star.setBounceY(Phaser.Math.FloatBetween(0.4, 0.8));
      return true;
    });

    this.bombs = this.physics.add.group();

    this.physics.add.collider(this.stars, this.platforms);
    this.physics.add.collider(this.bombs, this.platforms);
    this.physics.add.collider(this.player, this.bombs, this.hitBomb, undefined, this);

    this.physics.add.overlap(this.player, this.stars, this.collectStar, undefined, this);

    this.scoreText = this.add.text(16, 16, 'Score: 0', {
      fontSize: '20px',
      color: '#ffffff'
    });

    this.livesText = this.add.text(16, 50, 'Lives: ❤️❤️❤️', {
      fontSize: '20px',
      color: '#ffffff'
    });
  }

  private collectStar(player: any, star: any) {
    const s = star as Phaser.Physics.Arcade.Image;
    s.disableBody(true, true);

    this.score += 10;
    this.scoreText.setText('Score: ' + this.score);

    // All stars collected
    if (this.stars.countActive(true) === 0) {
      // Respawn stars
      this.stars.children.iterate((child) => {
        const c = child as Phaser.Physics.Arcade.Image;
        c.enableBody(true, c.x, 0, true, true);
        return true;
      });

      // Spawn a bomb
      const x = this.player.x < 400
        ? Phaser.Math.Between(400, 800)
        : Phaser.Math.Between(0, 400);

      const bomb = this.bombs.create(x, 16, 'bomb') as Phaser.Physics.Arcade.Image;
      bomb.setBounce(1);
      bomb.setCollideWorldBounds(true);
      bomb.setVelocity(Phaser.Math.Between(-200, 200), 20);
    }
  }

  private hitBomb(player: any, bomb: any) {
    const bombSprite = bomb as Phaser.Physics.Arcade.Image;
    bombSprite.disableBody(true, true);
    
    this.lives--;
    this.updateLivesDisplay();
    
    if (this.lives <= 0) {
      this.physics.pause();
      (player as Phaser.Physics.Arcade.Sprite).setTint(0xff0000);
      this.gameOver = true;
      this.showGameOverScreen();
    } else {
      // Flash the player red briefly to show damage
      (player as Phaser.Physics.Arcade.Sprite).setTint(0xff0000);
      this.time.delayedCall(200, () => {
        (player as Phaser.Physics.Arcade.Sprite).clearTint();
      });
    }
  }

  update() {
    if (this.gameOver || !this.cursors) return;

    if (this.cursors.left?.isDown) {
      this.player.setVelocityX(-160);
      this.player.anims.play('left', true);
    } else if (this.cursors.right?.isDown) {
      this.player.setVelocityX(160);
      this.player.anims.play('right', true);
    } else {
      this.player.setVelocityX(0);
      this.player.anims.play('turn');
    }

    if (this.cursors.up?.isDown && this.player.body.touching.down) {
      this.player.setVelocityY(-330);
    }
  }

  private updateLivesDisplay() {
    const hearts = '❤️'.repeat(this.lives);
    const emptyHearts = '🤍'.repeat(3 - this.lives);
    this.livesText.setText(`Lives: ${hearts}${emptyHearts}`);
  }

  private showGameOverScreen() {
    this.gameOverText = this.add.text(400, 250, 'GAME OVER', {
      fontSize: '48px',
      color: '#ff0000'
    }).setOrigin(0.5);

    this.restartButton = this.add.text(400, 320, 'Click to Restart', {
      fontSize: '24px',
      color: '#ffffff',
      backgroundColor: '#000000',
      padding: { x: 20, y: 10 }
    }).setOrigin(0.5).setInteractive();

    this.restartButton.on('pointerdown', () => {
      this.restartGame();
    });

    this.restartButton.on('pointerover', () => {
      this.restartButton.setStyle({ backgroundColor: '#333333' });
    });

    this.restartButton.on('pointerout', () => {
      this.restartButton.setStyle({ backgroundColor: '#000000' });
    });
  }

  private restartGame() {
    // Reset game state
    this.score = 0;
    this.lives = 3;
    this.gameOver = false;

    // Remove game over elements
    if (this.gameOverText) {
      this.gameOverText.destroy();
    }
    if (this.restartButton) {
      this.restartButton.destroy();
    }

    // Reset physics
    this.physics.resume();
    
    // Reset player
    this.player.clearTint();
    this.player.setPosition(100, 450);
    this.player.setVelocity(0, 0);

    // Reset stars
    this.stars.children.iterate((child) => {
      const star = child as Phaser.Physics.Arcade.Image;
      star.enableBody(true, star.x, 0, true, true);
      return true;
    });

    // Remove all bombs
    this.bombs.clear(true, true);

    // Update UI
    this.scoreText.setText('Score: 0');
    this.updateLivesDisplay();
  }
}